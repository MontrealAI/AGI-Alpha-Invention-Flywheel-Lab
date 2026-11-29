# SPDX-License-Identifier: Apache-2.0
import copy
import json
import tempfile
import unittest
from pathlib import Path
from bridge.economic_discovery import discover,validate_feed,FIELDS
from bridge.workflow_demo import FixtureRuntime
from bridge.workflows import WorkflowService

FEED=json.loads((Path(__file__).resolve().parents[1]/"examples/economic-discovery-feed.json").read_text())
ROUTE={"provider":"fixture","model":"authored-builder"}
def response(bad=False):
    candidates=[]
    for i in range(3):
        c={k:"Fixture "+k+" "+str(i) for k in FIELDS-{"source_ids"}}
        c["source_ids"]=["invented-source" if bad else FEED["sources"][i]["id"]]
        candidates.append(c)
    return {"summary":"Authored fixture","actions":[{"tool":"write_document","name":"opportunities.txt","content":json.dumps({"candidates":candidates})}],"done":True}

class DiscoveryTests(unittest.TestCase):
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
            service=WorkflowService(FixtureRuntime([response(True)]),Path(d))
            try:
                r=discover(service,FEED,ROUTE)
                self.assertEqual(r["status"],"HOLD_INVALID_PROPOSAL")
                self.assertEqual(r["proposals"],[])
            finally:
                service.close()
    def test_reject_future_source(self):
        feed=copy.deepcopy(FEED)
        feed["sources"][0]["observed_on"]="2027-01-01"
        with self.assertRaises(Exception):
            validate_feed(feed)
if __name__=="__main__":
    unittest.main()
