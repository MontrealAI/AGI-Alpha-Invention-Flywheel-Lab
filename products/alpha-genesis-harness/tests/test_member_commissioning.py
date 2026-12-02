"""Protected resource and model-scope integration checks."""

from base64 import urlsafe_b64encode
from email.message import Message
from hashlib import sha256
from http.server import HTTPServer
from io import BytesIO
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from time import time
import unittest
from urllib.error import HTTPError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import urlopen

from bridge.adapters import BridgeError
from bridge.member_enroll import connect
from bridge.member_lease import MemberLease
from bridge.omega_planner import plan


class SessionResponse(BytesIO):
    status = 200

    def __init__(self, lease):
        super().__init__(json.dumps(lease).encode())
        self.headers = Message()
        self.headers["Content-Type"] = "application/json"


class MemberCommissioningTests(unittest.TestCase):
    def test_oauth_connect_requires_matching_state_and_pkce_before_private_token_install(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            token = root / "token"
            chain = "a" * 96 + ":" + "b" * 96
            pins = root / "pins"
            pins.write_text(json.dumps({"chain_id":chain}))
            subject = "eip155:1:0x" + "c" * 40
            resource = "https://member.example.test/mcp"
            expires = int(time()) + 120
            challenge = []

            def resource_check(request, *, timeout):
                self.assertEqual(request.get_header("Authorization"), "Bearer header.access.signature")
                return SessionResponse({"schema":"frontier.member-session.v1","resource":resource,
                                        "subject":subject,"account":"member","chain":chain,"expires":expires})

            observed = []
            with HTTPServer(("127.0.0.1",0), None) as reservation:
                port = reservation.server_port
            issuer = "https://issuer.example.test"
            config = {"issuer":issuer,"authorization_endpoint":issuer+"/authorize",
                      "token_endpoint":issuer+"/token","client_id":"frontier-client","redirect_port":port}

            def browser(url):
                params = parse_qs(urlsplit(url).query)
                self.assertEqual(params["code_challenge_method"], ["S256"])
                self.assertEqual(params["resource"], [resource])
                challenge.append(params["code_challenge"][0])
                redirect, state = params["redirect_uri"][0], params["state"][0]

                def callback():
                    for value in ("other",state):
                        query = urlencode({"code":"member-code","state":value,"iss":issuer})
                        try:
                            with urlopen(redirect+"?"+query,timeout=4) as response:
                                observed.append(response.status)
                        except HTTPError as error:
                            observed.append(error.code)
                            error.close()

                thread = Thread(target=callback)
                thread.start()
                self.addCleanup(thread.join,5)
                return True

            def exchange(server, params):
                self.assertEqual(server, config)
                self.assertEqual(params["code"], "member-code")
                computed = urlsafe_b64encode(sha256(params["code_verifier"].encode()).digest()).decode().rstrip("=")
                self.assertEqual(challenge, [computed])
                self.assertFalse(token.exists())
                return "header.access.signature"

            member = MemberLease({"resource":resource,"subject":subject,"token_file":str(token)},
                                 "member",pins,opener=resource_check)
            self.assertEqual(connect(member,config,open_browser=browser,exchange=exchange)["expires"],expires)
            self.assertEqual(token.read_text(),"header.access.signature\n")
            if os.name != "nt":
                self.assertEqual(token.stat().st_mode & 0o077,0)
            self.assertEqual(observed, [400,200])

    def test_locally_bound_member_lease_needs_current_scope(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            token = root / "token"
            token.write_text("header.payload.signature\n")
            token.chmod(0o600)
            chain = "a" * 96 + ":" + "b" * 96
            pins = root / "pins"
            pins.write_text(json.dumps({"chain_id": chain}))
            config = {"resource":"https://member.example.test/mcp",
                      "subject":"eip155:1:0x" + "c" * 40, "token_file":str(token)}
            report = {"schema":"frontier.member-session.v1", "resource":config["resource"], "subject":config["subject"],
                      "account":"member", "chain":chain, "expires":int(time()) + 120}

            def remote(request, *, timeout):
                self.assertEqual(request.full_url, "https://member.example.test/member-session")
                self.assertEqual(request.get_header("Authorization"), "Bearer header.payload.signature")
                return SessionResponse(report)

            lease = MemberLease(config, "member", pins, opener=remote)
            lease.check()
            for field, value in (("account","other"),("chain","bad"),("expires",1)):
                with self.subTest(field=field):
                    original, report[field] = report[field], value
                    with self.assertRaisesRegex(BridgeError, "Refresh"):
                        lease.check()
                    report[field] = original

    def test_local_model_route_reuses_harness_provider_without_private_action_parameters(self):
        config = {"provider":{"kind":"openai", "base_url":"http://127.0.0.1:8080/v1", "models":{
            "local":{"input_per_million":"0","output_per_million":"0","max_output_tokens":384,"json_mode":True}}},
            "model":"local"}
        brief = {"objective":"Evaluate the evidence before deciding on procurement",
                 "actions":[{"id":"verify","label":"Verify exact evidence","after":[]}]}

        def infer(url, headers, body, timeout):
            self.assertEqual(url,"http://127.0.0.1:8080/v1/chat/completions")
            self.assertEqual(body["max_completion_tokens"],384)
            return {"choices":[{"finish_reason":"stop","message":{"content":'{"steps":["verify"]}'}}],
                    "usage":{"prompt_tokens":68,"completion_tokens":8}}

        self.assertEqual(plan(config, brief, request=infer), {"steps":["verify"]})
        config["provider"]["base_url"] = "https://unexpected.example.test/v1"
        with self.assertRaisesRegex(ValueError,"select a local"):
            plan(config, brief, request=infer)
