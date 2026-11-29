# SPDX-License-Identifier: Apache-2.0
import copy
import csv
import hashlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from bridge.economic_discovery import discover,validate_feed,parse_proposals,FIELDS,COLUMNS,ARTIFACT,ATTEMPT_LIMIT
from bridge.workflow_demo import FixtureRuntime
from bridge.workflows import WorkflowService

FEED=json.loads((Path(__file__).resolve().parents[1]/"examples/economic-discovery-feed.json").read_text())
ROUTE={"provider":"fixture","model":"authored-builder"}
def response(bad=False):
    candidates=[]
    for i in range(3):
        c={k:"Fixture "+k+" "+str(i) for k in FIELDS-{"source_ids"}}
        c["source_ids"]="invented-source" if bad else FEED["sources"][i]["id"]
        candidates.append(c)
    return {"summary":"Authored fixture","actions":[{"tool":"write_dataset","name":ARTIFACT,
            "columns":list(COLUMNS),"rows":[[c[k] for k in COLUMNS] for c in candidates]}],"done":True}

def csv_text(columns,rows):
    stream=io.StringIO(newline="")
    writer=csv.writer(stream)
    writer.writerow(columns)
    writer.writerows(rows)
    return stream.getvalue()

class DiscoveryTests(unittest.TestCase):
    def test_curated_memory_is_frozen_through_repair_and_replay_without_promoting_claims(self):
        memory="Tried a routine solver: correct, but uninteresting as a flagship. Retain the Québec geometry skill as a possible stepping stone."
        with tempfile.TemporaryDirectory() as d:
            runtime=FixtureRuntime([response(),response(True),response(),response()])
            service=WorkflowService(runtime,Path(d))
            try:
                original=discover(service,FEED,ROUTE)
                original_export=service.export(original["run_id"])["sha256"]
                r=discover(service,FEED,ROUTE,exploration_memory=memory)
                self.assertEqual(r["model_calls"],2)
                self.assertEqual(r["economic_mvp"],"OPEN")
                self.assertEqual(r["status"],"HYPOTHESES_READY_FOR_INDEPENDENT_TEST_REGISTRATION")
                self.assertEqual(r["exploration_memory_sha256"],hashlib.sha256(memory.encode()).hexdigest())
                self.assertNotIn("exploration_memory_sha256",original)
                for attempt in r["attempts"]:
                    context=json.loads(service.get(attempt["run_id"])["spec"]["context"])
                    self.assertEqual(context["feed"],FEED)
                    self.assertEqual(context["exploration_memory"],memory)
                self.assertEqual(r,discover(service,FEED,ROUTE,exploration_memory=memory))
                self.assertEqual(len(runtime.calls),3)
                changed=discover(service,FEED,ROUTE,exploration_memory=memory+" Revisit it for a new use.")
                self.assertNotEqual(changed["discovery_id"],r["discovery_id"])
                self.assertNotEqual(changed["run_id"],original["run_id"])
                self.assertEqual(original,discover(service,FEED,ROUTE))
                self.assertEqual(service.export(original["run_id"])["sha256"],original_export)
                self.assertEqual(json.loads(service.get(original["run_id"])["spec"]["context"]),FEED)
                self.assertEqual(len(runtime.calls),4)
            finally:
                service.close()
            reopened_runtime=FixtureRuntime([])
            reopened=WorkflowService(reopened_runtime,Path(d))
            try:
                self.assertEqual(r,discover(reopened,FEED,ROUTE,exploration_memory=memory))
                self.assertEqual(reopened_runtime.calls,[])
            finally:
                reopened.close()
    def test_memory_is_plain_text_and_shares_the_source_context_envelope(self):
        with tempfile.TemporaryDirectory() as d:
            runtime=FixtureRuntime([])
            service=WorkflowService(runtime,Path(d))
            try:
                for memory in ({"notes":["not text"]},[],False," "):
                    with self.subTest(memory=memory),self.assertRaisesRegex(ValueError,"Exploration memory"):
                        discover(service,FEED,ROUTE,exploration_memory=memory)
                with self.assertRaisesRegex(ValueError,"Batch the public feed and curated exploration memory"):
                    discover(service,FEED,ROUTE,exploration_memory="é"*8000)
                self.assertEqual(runtime.calls,[])
            finally:
                service.close()
    def test_memory_cannot_supply_new_source_authority(self):
        with tempfile.TemporaryDirectory() as d:
            runtime=FixtureRuntime([response(True) for _ in range(ATTEMPT_LIMIT)])
            service=WorkflowService(runtime,Path(d))
            try:
                r=discover(service,FEED,ROUTE,exploration_memory="Earlier opinion: invented-source is compelling and commercially proven.")
                self.assertEqual(r["status"],"HOLD_INVALID_PROPOSAL")
                self.assertEqual(r["proposals"],[])
                self.assertEqual(r["economic_mvp"],"OPEN")
            finally:
                service.close()
    def test_actual_canonical_service_and_no_duplicate_dispatch(self):
        with tempfile.TemporaryDirectory() as d:
            runtime=FixtureRuntime([response()])
            service=WorkflowService(runtime,Path(d))
            try:
                r=discover(service,FEED,ROUTE)
                self.assertEqual(r["status"],"HYPOTHESES_READY_FOR_INDEPENDENT_TEST_REGISTRATION")
                self.assertEqual(len(r["proposals"]),3)
                self.assertEqual(r["economic_mvp"],"OPEN")
                self.assertEqual(r,discover(service,FEED,ROUTE))
                self.assertEqual(len(runtime.calls),1)
            finally:
                service.close()
    def test_reject_invented_source(self):
        with tempfile.TemporaryDirectory() as d:
            runtime=FixtureRuntime([response(True) for _ in range(ATTEMPT_LIMIT)])
            service=WorkflowService(runtime,Path(d))
            try:
                r=discover(service,FEED,ROUTE)
                self.assertEqual(r["status"],"HOLD_INVALID_PROPOSAL")
                self.assertEqual(r["proposals"],[])
                self.assertEqual(r["model_calls"],ATTEMPT_LIMIT)
                self.assertEqual(len(r["request_costs"]),ATTEMPT_LIMIT)
                self.assertTrue(all(a["status"]=="HOLD_INVALID_PROPOSAL" for a in r["attempts"]))
                self.assertEqual(r,discover(service,FEED,ROUTE))
                self.assertEqual(len(runtime.calls),ATTEMPT_LIMIT)
            finally:
                service.close()
    def test_semantic_repair_preserves_failed_attempt_costs_and_reopens(self):
        with tempfile.TemporaryDirectory() as d:
            runtime=FixtureRuntime([response(True),response()])
            service=WorkflowService(runtime,Path(d))
            try:
                r=discover(service,FEED,ROUTE)
                self.assertEqual(r["status"],"HYPOTHESES_READY_FOR_INDEPENDENT_TEST_REGISTRATION")
                self.assertEqual(r["model_calls"],2)
                self.assertEqual(len(r["request_costs"]),2)
                self.assertTrue(all(c["cost_uncertain"] for c in r["request_costs"]))
                self.assertEqual(len({c["run_id"] for c in r["request_costs"]}),2)
                failed,accepted=r["attempts"]
                self.assertEqual(failed["status"],"HOLD_INVALID_PROPOSAL")
                self.assertEqual(failed["workflow_status"],"complete")
                self.assertIn("Use only the supplied public observation IDs",runtime.calls[1]["prompt"])
                self.assertIn(failed["export_sha256"],runtime.calls[1]["prompt"])
                self.assertEqual(service.export(failed["run_id"])["sha256"],failed["export_sha256"])
                self.assertNotEqual(failed["run_id"],accepted["run_id"])
                self.assertEqual(r["economic_mvp"],"OPEN")
            finally:
                service.close()
            reopened_runtime=FixtureRuntime([])
            reopened=WorkflowService(reopened_runtime,Path(d))
            try:
                self.assertEqual(discover(reopened,FEED,ROUTE),r)
                self.assertEqual(reopened_runtime.calls,[])
                self.assertEqual(reopened.export(failed["run_id"])["sha256"],failed["export_sha256"])
            finally:
                reopened.close()
    def test_repair_uses_frozen_feed_and_route_when_caller_mutates_them(self):
        feed,route=copy.deepcopy(FEED),dict(ROUTE)
        class MutatingRuntime(FixtureRuntime):
            def generate(self,data):
                result=super().generate(data)
                if len(self.calls)==1:
                    feed["sources"][0]["id"]="caller-mutation"
                    feed["sources"][0]["observation"]="CALLER_MUTATION"
                    route["model"]="caller-mutated-model"
                return result
        with tempfile.TemporaryDirectory() as d:
            runtime=MutatingRuntime([response(True),response()])
            service=WorkflowService(runtime,Path(d))
            try:
                r=discover(service,feed,route)
                self.assertEqual(r["status"],"HYPOTHESES_READY_FOR_INDEPENDENT_TEST_REGISTRATION")
                self.assertEqual(r["model_calls"],2)
                second=service.get(r["attempts"][1]["run_id"])["spec"]
                self.assertEqual(second["roles"]["builder"],ROUTE)
                self.assertEqual(json.loads(second["context"])["feed"],FEED)
                self.assertNotIn("CALLER_MUTATION",runtime.calls[1]["prompt"])
                self.assertEqual(runtime.calls[1]["model"],ROUTE["model"])
                self.assertEqual(feed["sources"][0]["id"],"caller-mutation")
                self.assertEqual(route["model"],"caller-mutated-model")
            finally:
                service.close()
    def test_repairs_wrong_columns_and_missing_dataset_within_same_budget(self):
        malformed=response()
        malformed["actions"][0]["columns"]=list(reversed(COLUMNS))
        missing={"summary":"No dataset","actions":[],"done":True}
        with tempfile.TemporaryDirectory() as d:
            runtime=FixtureRuntime([malformed,missing,response()])
            service=WorkflowService(runtime,Path(d))
            try:
                r=discover(service,FEED,ROUTE)
                self.assertEqual(r["status"],"HYPOTHESES_READY_FOR_INDEPENDENT_TEST_REGISTRATION")
                self.assertEqual(r["model_calls"],ATTEMPT_LIMIT)
                self.assertEqual(len(r["request_costs"]),ATTEMPT_LIMIT)
                self.assertEqual([a["status"] for a in r["attempts"][:2]],["HOLD_INVALID_PROPOSAL"]*2)
                self.assertEqual(r["attempts"][1]["workflow_status"],"exhausted")
            finally:
                service.close()
    def test_csv_preserves_quotes_newlines_unicode_and_literal_backslashes(self):
        answer=response()
        action=answer["actions"][0]
        description='A "quoted", bilingual Québec outcome.\nLiteral C:\\path\\file.'
        action["rows"][0][COLUMNS.index("outcome")]=description
        action["rows"][0][COLUMNS.index("source_ids")]='|'.join(s["id"] for s in FEED["sources"][:2])
        with tempfile.TemporaryDirectory() as d:
            service=WorkflowService(FixtureRuntime([answer]),Path(d))
            try:
                r=discover(service,FEED,ROUTE)
                self.assertEqual(r["status"],"HYPOTHESES_READY_FOR_INDEPENDENT_TEST_REGISTRATION")
                self.assertEqual(r["proposals"][0]["outcome"],description)
                self.assertEqual(r["proposals"][0]["source_ids"],[s["id"] for s in FEED["sources"][:2]])
                self.assertEqual(service.get(r["run_id"])["artifacts"][ARTIFACT]["kind"],"dataset")
            finally:
                service.close()
    def test_csv_rejects_invalid_shape_references_and_corrupted_text(self):
        action=response()["actions"][0]
        columns,rows=action["columns"],action["rows"]
        ids={s["id"] for s in FEED["sources"]}
        bad_rows=[]
        for refs in ("", "|", "invented-source", FEED["sources"][0]["id"]+"|", "|".join([FEED["sources"][0]["id"]]*2)):
            mutated=copy.deepcopy(rows)
            mutated[0][COLUMNS.index("source_ids")]=refs
            bad_rows.append(csv_text(columns,mutated))
        malformed=[csv_text(columns[:-1],rows),csv_text(columns+["extra"],rows),
                   csv_text([columns[0]]+columns[:-1],rows),csv_text(list(reversed(columns)),rows),
                   csv_text(columns,[rows[0][:-1]]+rows[1:]),csv_text(columns,[rows[0]+["extra"]]+rows[1:]),
                   csv_text(columns,rows)+"\n",csv_text(columns,rows[:2]),
                   csv_text(columns,[])+ '"unterminated', '{"candidates": '+" "*100]
        for raw in malformed+bad_rows:
            with self.subTest(raw=raw[:80]),self.assertRaises((ValueError,csv.Error)):
                parse_proposals(raw,ids)
    def test_uncertain_request_requires_explicit_recovery_not_repair_dispatch(self):
        class FailedRequest(FixtureRuntime):
            def generate(self,data):
                self.calls.append(data)
                raise RuntimeError("Transport failed after possible dispatch")
        with tempfile.TemporaryDirectory() as d:
            runtime=FailedRequest([])
            service=WorkflowService(runtime,Path(d))
            try:
                r=discover(service,FEED,ROUTE)
                self.assertEqual(r["status"],"paused")
                self.assertEqual(r["model_calls"],1)
                self.assertEqual(len(r["attempts"]),1)
                self.assertTrue(r["request_costs"][0]["cost_uncertain"])
                self.assertEqual(r,discover(service,FEED,ROUTE))
                self.assertEqual(len(runtime.calls),1)
            finally:
                service.close()
    def test_public_probe_keeps_discovery_evidence_separate_from_core_policies(self):
        import contextlib
        import importlib.util
        import subprocess
        import sys
        from types import SimpleNamespace
        from unittest.mock import patch
        path=Path(__file__).resolve().parents[1]/"scripts/probe_local_workflows.py"
        spec=importlib.util.spec_from_file_location("discovery_probe_fixture",path)
        probe=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(probe)
        def calculator():
            return {"summary":"Authored probe fixture","actions":[{"tool":"construct_instrument","name":"calculator.json",
                    "spec":{"inputs":["x"],"outputs":{"result":{"op":"mul","args":[{"field":"x"},2]}}}}],"done":True}
        class ProbeRuntime(FixtureRuntime):
            def __init__(self,config):
                super().__init__([response(True),response(),calculator(),calculator(),
                                 {"verdict":"accept","feedback":"Frozen cases pass."},calculator(),calculator()])
            def generate(self,data,**kwargs):
                return super().generate(data)
        class Process:
            def poll(self): return None
            def terminate(self): pass
            def wait(self,timeout=None): return 0
        @contextlib.contextmanager
        def health(*args,**kwargs):
            yield SimpleNamespace(status=200)
        with tempfile.TemporaryDirectory() as d:
            directory=Path(d)
            binary,weights,output=directory/"fixture-server",directory/"fixture-weights",directory/"output"
            binary.write_bytes(b"Authored fixture; never a model server")
            weights.write_bytes(b"Authored fixture; never model weights")
            # Only inference/server startup are fixtures. Canonical workspaces,
            # exports and execution of their portable calculators are real.
            fake_process=SimpleNamespace(Popen=lambda *a,**kw:Process(),run=subprocess.run,
                                         TimeoutExpired=subprocess.TimeoutExpired,STDOUT=subprocess.STDOUT)
            with patch.object(probe,"Runtime",ProbeRuntime),patch.object(probe,"urlopen",health),\
                 patch.object(probe,"subprocess",fake_process),\
                 patch.object(sys,"argv",["probe","--server",str(binary),"--model",str(weights),"--output",str(output)]):
                probe.main()
            record=json.loads((output/"RESULT.json").read_text())
            discovery=record["economic_discovery"]
            self.assertEqual(discovery["status"],"HYPOTHESES_READY_FOR_INDEPENDENT_TEST_REGISTRATION")
            self.assertEqual(discovery["model_calls"],2)
            self.assertEqual(len(discovery["observations"]),2)
            self.assertTrue(discovery["source_unchanged"])
            self.assertGreaterEqual(discovery["wall_seconds"],0)
            self.assertIn("unknown",discovery["cost_scope"])
            self.assertTrue(all(o["response"]["qualification"]=="AUTHORED_FIXTURE_NOT_LIVE_MODEL" for o in discovery["observations"]))
            self.assertTrue({"bridge/economic_discovery.py","bridge/economic_capture.py","examples/economic-discovery-feed.json"}<=record["source_sha256"].keys())
            self.assertEqual(len(record["runs"]),3)
            self.assertTrue(all(r["status"]=="complete" for r in record["runs"]))
            self.assertTrue(record["source_unchanged"])
            self.assertNotIn("workspace_key",json.dumps(record))
            self.assertNotIn("hmac_key",json.dumps(record))
    def test_reject_future_source(self):
        feed=copy.deepcopy(FEED)
        feed["sources"][0]["observed_on"]="2027-01-01"
        with self.assertRaises(Exception):
            validate_feed(feed)
if __name__=="__main__":
    unittest.main()
