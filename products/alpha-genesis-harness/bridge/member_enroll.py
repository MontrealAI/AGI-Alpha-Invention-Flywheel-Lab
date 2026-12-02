# SPDX-License-Identifier: Apache-2.0
"""Obtain a short-lived protected FRONTIER lease through approved native OAuth."""

from argparse import ArgumentParser
from base64 import urlsafe_b64encode
from hashlib import sha256
from hmac import compare_digest
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
from pathlib import Path
import re
from secrets import token_urlsafe
from stat import S_ISDIR
from tempfile import NamedTemporaryFile
from time import monotonic
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import ProxyHandler, Request, build_opener
import webbrowser

from .member_lease import MemberLease, NoRedirect, TOKEN


SCOPE = "frontier:member:read"
CALLBACK = "/frontier-oauth"
MAX_RESPONSE = 24 * 1024


def _endpoint(url):
    parsed = urlsplit(url)
    if (parsed.scheme != "https" or not parsed.hostname or parsed.username is not None or parsed.password is not None
            or parsed.query or parsed.fragment):
        raise ValueError("enroll exact HTTPS OAuth settings")
    return parsed.scheme, parsed.netloc


def _config(raw):
    fields = {"issuer", "authorization_endpoint", "token_endpoint", "client_id", "redirect_port"}
    if type(raw) is not dict or set(raw) != fields:
        raise ValueError("enroll exact OAuth endpoints and the client's registered loopback callback")
    issuer = _endpoint(raw["issuer"])
    if (_endpoint(raw["authorization_endpoint"]) != issuer or _endpoint(raw["token_endpoint"]) != issuer
            or type(raw["client_id"]) is not str or not re.fullmatch(r"[A-Za-z0-9_.:-]{1,128}", raw["client_id"])
            or type(raw["redirect_port"]) is not int
            or raw["redirect_port"] not in range(1024, 65536)):
        raise ValueError("OAuth endpoints must be served by the enrolled issuer and the callback must use its registered port")
    return raw


def _exchange(config, fields):
    request = Request(config["token_endpoint"], data=urlencode(fields).encode("ascii"),
                      headers={"Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json"})
    with build_opener(ProxyHandler({}), NoRedirect()).open(request, timeout=10) as response:
        if response.headers.get_content_type() != "application/json":
            raise ValueError("the issuer did not return a JSON authorization response")
        result = response.read(MAX_RESPONSE + 1)
    if not 1 <= len(result) <= MAX_RESPONSE:
        raise ValueError("the issuer response exceeds its envelope")
    value = json.loads(result)
    if (type(value) is not dict or str(value.get("token_type")).lower() != "bearer"
            or type(value.get("access_token")) is not str or not TOKEN.fullmatch(value["access_token"])):
        raise ValueError("the issuer did not return a supported short-lived bearer")
    return value["access_token"]


def _callback(config, path, expected):
    parsed = urlsplit(path)
    if parsed.path != CALLBACK or parsed.netloc or parsed.scheme or parsed.fragment or len(parsed.query) > 4096:
        return None
    params = parse_qs(parsed.query, strict_parsing=True, max_num_fields=8)
    fields = {"code", "state", "iss", "session_state", "error", "error_description", "error_uri"}
    if (set(params) - fields or any(len(items) != 1 for items in params.values())
            or not compare_digest(params.get("state", [""])[0].encode("utf-8"), expected.encode("ascii"))
            or params.get("iss", [config["issuer"]])[0] != config["issuer"]):
        return None
    if "error" in params and "code" not in params:
        return False
    code = params.get("code", [""])[0]
    return code if re.fullmatch(r"[!-~]{1,2048}", code) else None


def _save(path, token):
    parent = path.parent.lstat()
    if (not S_ISDIR(parent.st_mode) or path.is_symlink()
            or os.name != "nt" and (parent.st_mode & 0o077 or parent.st_uid != os.getuid())):
        raise ValueError("store the member lease in a private owner-controlled directory")
    temporary = None
    try:
        with NamedTemporaryFile(mode="w", encoding="ascii", dir=path.parent, delete=False) as writer:
            temporary = Path(writer.name)
            writer.write(token + "\n")
            writer.flush()
            os.fsync(writer.fileno())
        os.replace(temporary, path)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def connect(lease, configuration, *, open_browser=webbrowser.open, exchange=_exchange):
    config = _config(configuration)
    state, verifier = token_urlsafe(32), token_urlsafe(48)
    challenge = urlsafe_b64encode(sha256(verifier.encode("ascii")).digest()).decode("ascii").rstrip("=")
    host = f"127.0.0.1:{config['redirect_port']}"
    redirect = f"http://{host}{CALLBACK}"
    code = None

    class BrowserReturn(BaseHTTPRequestHandler):
        def setup(self):
            self.request.settimeout(2)
            super().setup()

        def log_message(self, *_args):
            pass

        def do_GET(self):
            nonlocal code
            received = None
            if self.headers.get_all("Host") == [host]:
                try:
                    received = _callback(config, self.path, state)
                except ValueError:
                    pass
            code = received if received is not None else code
            label = ("Authorization returned. Continue in the companion. / Reprenez dans le compagnon." if received is not None
                     else "This callback did not match the request. / Cette réponse ne correspond pas à la demande.")
            self.send_response(200 if received is not None else 400)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Referrer-Policy", "no-referrer")
            self.end_headers()
            self.wfile.write(label.encode("utf-8"))

    params = {"response_type": "code", "client_id": config["client_id"], "scope": SCOPE, "resource": lease.resource,
              "redirect_uri": redirect, "state": state, "code_challenge": challenge, "code_challenge_method": "S256"}
    with HTTPServer(("127.0.0.1", config["redirect_port"]), BrowserReturn) as listener:
        listener.timeout = 0.5
        if not open_browser(config["authorization_endpoint"] + "?" + urlencode(params)):
            raise ValueError("the local system could not open the approved browser")
        deadline = monotonic() + 180
        while code is None and monotonic() < deadline:
            listener.handle_request()
    if code is None:
        raise ValueError("the member authorization expired before a valid browser callback")
    if code is False:
        raise ValueError("the issuer declined this member authorization")
    fields = {"grant_type": "authorization_code", "client_id": config["client_id"], "resource": lease.resource,
              "redirect_uri": redirect, "code_verifier": verifier, "code": code}
    token = exchange(config, fields)
    confirmed = lease.check(token)
    _save(lease.token_file, token)
    return {"scope": SCOPE, "expires": confirmed["expires"], "paired_member_verified": True}


def main(argv=None):
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--config", required=True, type=Path, help="approved local member and OAuth client settings")
    args = parser.parse_args(argv)
    try:
        with args.config.open("rb") as source:
            config = json.loads(source.read(MAX_RESPONSE + 1))
        if type(config) is not dict or set(config) != {"member", "account", "pins", "oauth"}:
            raise ValueError("provide the enrolled member, account, certified pins and OAuth client")
        print(json.dumps(connect(MemberLease(config["member"], config["account"], config["pins"]), config["oauth"])))
    except (OSError, ValueError, TypeError, KeyError):
        parser.exit(2, "The approved member authorization did not complete. Check the private configuration and issuer.\n")


if __name__ == "__main__":
    main()
