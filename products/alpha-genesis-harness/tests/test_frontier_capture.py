# SPDX-License-Identifier: Apache-2.0
import http.client
import importlib.util
import json
from pathlib import Path
import tempfile
import threading
import unittest

from bridge import frontier_capture, workshop
from bridge.adapters import BridgeError
from bridge.server import HarnessServer, LOADED_SOURCE_SHA256
from bridge.workflows import WorkflowService
from test_workshop import AuthoredTransport, authored_request, candidate


def pin(symbol):
    return symbol * 96 + ":" + symbol * 96


def agreement(reward_class="FC-I"):
    return {
        "schema": frontier_capture.AGREEMENT, "route": frontier_capture.ROUTE,
        "chain_id": pin("1"), "source": "2" * 40,
        "opportunity": pin("3"), "revision": pin("4"),
        "reward_class": reward_class, "milestone": "working-instrument",
        "sponsor": "sponsor", "worker": "worker", "reviewer": "reviewer", "arbiter": "arbiter",
        "amount": 18, "expires": 90, "policy": pin("5"), "rights": pin("6"), "dependencies": [],
    }


class FrontierCaptureTests(unittest.TestCase):
    def setUp(self):
        self.folder = tempfile.TemporaryDirectory()
        self.addCleanup(self.folder.cleanup)
        self.runtime = AuthoredTransport(candidate("2*x"), candidate("2*x"), candidate("2*x"))
        workspace = Path(self.folder.name) / "work"
        self.server = HarnessServer(("127.0.0.1", 0), config={"local_only": True}, workspace=workspace)
        self.addCleanup(self.server.server_close)
        self.server._workflows = WorkflowService(self.runtime, workspace, server_source_sha256=LOADED_SOURCE_SHA256)
        self.service = self.server.workflows
        self.run = workshop.register(self.service, authored_request())
        self.service.step(self.run["id"])
        self.inspected = frontier_capture.inspect(self.service, {"run_id": self.run["id"]})
        self.request = {
            "run_id": self.run["id"], "revision": self.inspected["revision"], "artifact": "instrument.json",
            "agreement_json": json.dumps(agreement()), "references": {"costs": "b" * 64}, "salt": "a1" * 32,
        }

    def test_private_handoff_binds_the_actual_persisted_mission(self):
        self.assertEqual(self.inspected["acceptance"], {"checked": 3, "passed": 3})
        self.assertGreater(self.inspected["graph"]["nodes"], 4)
        self.assertEqual(self.inspected["unknown_request_costs"], 1)
        packet = frontier_capture.prepare(self.service, self.request)
        self.assertEqual(packet, frontier_capture.prepare(self.service, self.request))
        self.assertEqual(packet["schema"], "frontier.capture-private-handoff.v1")
        self.assertEqual(packet["evidence"]["agreement"], packet["agreement_id"])
        self.assertEqual(packet["native_job_id"], packet["entitlement_id"][:64])
        # Independent vectors from sovereign_compute.frontier_capture v1.
        self.assertEqual(packet["agreement_id"],
                         "df7dd317f8b815fa1c49708731454797b1b089c4874f23ff5f72f6d6c2615aa2637770c106dfb38f9b6fcbd34a1eb659:"
                         "06f4e81c5a79c8ad36b086a90ad6fa019c2140885ed9a355c91612296b02c263af64bcd432b116fef8913db5b79c954f")
        self.assertEqual(packet["native_job_id"], "08dac5b9849a01a1de6ecc7c76fcd7b6405a7ea39c5d9e2010891e02f1b14429")
        self.assertEqual(packet["local"]["graph"], self.inspected["graph"])
        self.assertEqual(packet["sovereign_status"], "UNVERIFIED")
        self.assertEqual(packet["commercial_status"], "UNVERIFIED")
        self.assertFalse(packet["local"]["complete_cost_known"])
        self.assertNotIn("90317", json.dumps(packet))
        changed = frontier_capture.prepare(self.service, {**self.request, "salt": "bc" * 32})
        self.assertEqual(changed["native_job_id"], packet["native_job_id"])
        self.assertNotEqual(changed["evidence_commitment"], packet["evidence_commitment"])

    def test_sponsor_bound_handoff_names_the_native_job(self):
        terms = {**agreement(), "route": frontier_capture.BOUND_ROUTE}
        request = {**self.request, "agreement_json": json.dumps(terms)}
        packet = frontier_capture.prepare(self.service, request)
        # Independent vector from the installed RC.12 native Job resolver.
        self.assertEqual(packet["native_job_id"], "@fc.l3mnb4aeufrsjkweqm4sxbmixltsjxd2jbu5ymbkhjj7tui6w7ca")
        legacy = frontier_capture.prepare(self.service, self.request)
        self.assertEqual(packet["entitlement_id"], legacy["entitlement_id"])
        self.assertNotEqual(packet["agreement_id"], legacy["agreement_id"])
        changed = frontier_capture.prepare(self.service, {
            **request, "agreement_json": json.dumps({**terms, "sponsor": "another-sponsor"}),
        })
        self.assertNotEqual(changed["native_job_id"], packet["native_job_id"])

    def test_ambiguous_inputs_and_stale_or_revoked_work_are_refused(self):
        duplicate = self.request["agreement_json"].replace('"amount": 18', '"amount": 19, "amount": 18')
        for agreement_json in (duplicate, json.dumps({**agreement(), "amount": 2**53}),
                               json.dumps({**agreement(), "amount": 1.0}), json.dumps({**agreement(), "amount": True}),
                               json.dumps({**agreement(), "dependencies": [pin(c) for c in "123456789abcdef00"]}),
                               json.dumps({**agreement(), "reviewer": "worker"})):
            with self.subTest(agreement_json=agreement_json), self.assertRaises(BridgeError):
                frontier_capture.prepare(self.service, {**self.request, "agreement_json": agreement_json})
        for alteration in ({"salt": "0" * 64}, {"revision": "b" * 64}, {"artifact": "RUN_INSTRUMENT.py"},
                           {"references": {"comparison": "https://example.com/results"}}, {"stage": "SETTLED"}):
            with self.subTest(alteration=alteration), self.assertRaises(BridgeError):
                frontier_capture.prepare(self.service, {**self.request, **alteration})
        workshop.operate(self.service, "revoke", {"run_id": self.run["id"], "revision": self.inspected["revision"]})
        with self.assertRaisesRegex(BridgeError, "passing final checks"):
            frontier_capture.prepare(self.service, self.request)

    def test_successor_uses_an_actual_fresh_harness_inheritance(self):
        native_successor = {**agreement("FC-S"), "dependencies": [pin("7")]}
        data = {**self.request, "agreement_json": json.dumps(native_successor),
                "references": {"comparison": "c" * 64}}
        with self.assertRaisesRegex(BridgeError, "predecessor"):
            frontier_capture.prepare(self.service, data)
        successor = workshop.register(self.service, {
            **authored_request("3", (14, 16, 19)), "inherit": self.run["id"], "loop": "successor",
        })
        self.service.step(successor["id"])
        view = frontier_capture.inspect(self.service, {"run_id": successor["id"]})
        packet = frontier_capture.prepare(self.service, {**data, "run_id": view["run_id"], "revision": view["revision"]})
        self.assertEqual(view["predecessor"], self.run["id"])
        self.assertRegex(packet["evidence"]["retention"], frontier_capture.DUAL)
        self.assertEqual(packet["flywheel"]["record"]["provenance"]["predecessor"], self.run["id"])
        self.assertEqual(packet["sovereign_status"], "UNVERIFIED")

    def test_flywheel_replays_the_retained_source_under_typed_conditions(self):
        source = Path(__file__).resolve().parents[3] / "flywheel" / "retention.py"
        if not source.is_file():
            self.skipTest("Flywheel cross-product replay uses the source repository")
        spec = importlib.util.spec_from_file_location("native_flywheel_retention", source)
        retention = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(retention)
        packet = frontier_capture.prepare(self.service, self.request)
        native_record = packet["flywheel"]
        store = Path(self.folder.name) / "retention"
        self.assertEqual(retention.store(store, native_record["record"]), native_record["sha256"])
        where = {"schema_version": 1, "conditions": native_record["record"]["applicability"]["conditions"]}
        result = retention.retrieve(store, where, self.service.root)
        self.assertEqual([r["id"] for r in result["records"]], [native_record["sha256"]])
        changed = {**where, "conditions": {**where["conditions"], "family": "changed"}}
        self.assertEqual(retention.retrieve(store, changed, self.service.root)["records"], [])

    def test_http_normal_entry_point_uses_loopback_session(self):
        thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        thread.start()
        try:
            def call(method, path, data=None, origin=None, token=None):
                connection = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=5)
                try:
                    headers = {"X-Harness-Client": "browser"}
                    if data is not None:
                        headers["Content-Type"] = "application/json"
                    if origin:
                        headers["Origin"] = origin
                    if token:
                        headers["X-Harness-Token"] = token
                    connection.request(method, path, json.dumps(data) if data is not None else None, headers)
                    response = connection.getresponse()
                    return response.status, response.read()
                finally:
                    connection.close()
            page = call("GET", "/frontier-capture.html?lang=fr&run=" + self.run["id"])
            self.assertEqual(page[0], 200)
            self.assertIn(b"frontier-capture.js", page[1])
            session = json.loads(call("GET", "/api/session")[1])["token"]
            route = "/api/frontier-capture/prepare"
            denied = json.loads(call("POST", route, self.request, "https://example.com", session)[1])
            self.assertEqual(denied["error"]["code"], "ORIGIN")
            status, result = call("POST", route, self.request)
            self.assertEqual((status, json.loads(result)["error"]["code"]), (403, "TOKEN"))
            status, result = call("POST", route, self.request, self.server.origin, session)
            self.assertEqual((status, json.loads(result)["stage"]), (200, "PRIVATE_DRAFT"))
        finally:
            self.server.shutdown()
            thread.join()


if __name__ == "__main__":
    unittest.main()
