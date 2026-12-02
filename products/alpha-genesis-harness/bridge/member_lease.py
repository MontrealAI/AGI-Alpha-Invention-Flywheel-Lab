# SPDX-License-Identifier: Apache-2.0
"""Verify the current protected FRONTIER membership before local Ω operations."""

import json
import os
from pathlib import Path
import re
from stat import S_ISREG
from time import time
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

from .adapters import BridgeError


SUBJECT = re.compile(r"eip155:1:0x[0-9a-f]{40}\Z")
TOKEN = re.compile(r"[A-Za-z0-9_.-]{1,8192}\Z")
CHAIN = re.compile(r"[0-9a-f]{96}:[0-9a-f]{96}\Z")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *_args, **_kwargs):
        raise ValueError("member authorization cannot redirect")


class MemberLease:
    def __init__(self, config, account, pins, *, opener=None):
        if (type(config) is not dict or set(config) != {"resource", "subject", "token_file"}
                or any(type(value) is not str for value in config.values())):
            raise ValueError("select an exact protected resource, subject and private local access token")
        endpoint = urlsplit(config["resource"])
        self.token_file = Path(config["token_file"])
        if (endpoint.scheme != "https" or not endpoint.hostname or endpoint.path != "/mcp"
                or endpoint.username is not None or endpoint.password is not None or endpoint.query or endpoint.fragment
                or not SUBJECT.fullmatch(config["subject"]) or not self.token_file.is_absolute()):
            raise ValueError("invalid protected membership binding")
        self.resource = config["resource"]
        self.endpoint = endpoint._replace(path="/member-session").geturl()
        self.subject, self.account = config["subject"], account
        self.pins = Path(pins)
        self.opener = opener if opener is not None else build_opener(ProxyHandler({}), NoRedirect()).open

    def _token(self):
        if self.token_file.is_symlink():
            raise ValueError("access token must be a private regular file")
        fd = os.open(self.token_file, os.O_RDONLY | getattr(os, "O_NOFOLLOW", 0) | getattr(os, "O_NONBLOCK", 0))
        with os.fdopen(fd, "rb") as reader:
            stat = os.fstat(reader.fileno())
            if (not S_ISREG(stat.st_mode) or os.name != "nt" and (stat.st_mode & 0o077 or stat.st_uid != os.getuid())):
                raise ValueError("access token must be a private regular file owned by this process")
            value = reader.read(8194).decode("ascii").rstrip("\n")
        if not TOKEN.fullmatch(value):
            raise ValueError("invalid access token")
        return value

    def check(self, token=None):
        try:
            token = self._token() if token is None else token
            if type(token) is not str or not TOKEN.fullmatch(token):
                raise ValueError("invalid access token")
            request = Request(self.endpoint, headers={"Authorization": "Bearer " + token,
                                                     "Accept": "application/json"})
            with self.opener(request, timeout=5) as response:
                if response.status != 200 or response.headers.get_content_type() != "application/json":
                    raise ValueError("member session could not be verified")
                raw = response.read(2049)
            if len(raw) > 2048:
                raise ValueError("member lease exceeds its envelope")
            with self.pins.open("rb") as reader:
                chain = json.loads(reader.read(4096))["chain_id"]
            lease = json.loads(raw)
            if (lease != {"schema": "frontier.member-session.v1", "resource": self.resource, "subject": self.subject,
                          "account": self.account, "chain": chain, "expires": lease["expires"]}
                    or type(chain) is not str or not CHAIN.fullmatch(chain)
                    or type(lease["expires"]) is not int or not time() < lease["expires"] <= time() + 900):
                raise ValueError("protected member session differs from the paired account")
            return lease
        except (OSError, ValueError, KeyError, TypeError) as error:
            raise BridgeError("OMEGA_MEMBER_ACCESS", "Refresh the protected FRONTIER member session.", 403) from error
