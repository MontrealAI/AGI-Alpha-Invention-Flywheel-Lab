# SPDX-License-Identifier: Apache-2.0
"""Signed synthetic receipts test rejection and arithmetic, never establish real commerce."""
import copy
import hashlib
import tempfile
import unittest
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives import serialization

from bridge.economic_capture import register, run
from bridge.economic_closeout import COSTS, SCHEMA, assess, review
from bridge.workflow_demo import FixtureRuntime
from bridge.workflows import WorkflowService, digest, encoded
from test_economic_capture import campaign, answers

ADVANCE_RECORD = b"AUTHORED TEST ONLY: frozen advance source"

def build(root, receipt):
    c = receipt["candidates"][0]
    rows = []
    def src(role, origin, raw=None):
        ident = "e"+str(len(rows))
        if raw is None:
            raw = ("AUTHORED TEST ONLY: "+role+" "+ident).encode()
        (root/ident).write_bytes(raw)
        rows.append(dict(id=ident, file=ident, sha256=hashlib.sha256(raw).hexdigest(), role=role, origin=origin))
        return ident
    def delivery(outcome, artifact, i):
        who = "beneficiary"+str(i)
        costs = dict.fromkeys(COSTS, 0)
        costs["construction"] = 100
        return dict(outcome=outcome, beneficiary=who, artifact_sha256=artifact,
                    contract=src("beneficiary_contract",who), acceptance=src("beneficiary_acceptance",who),
                    settlement=src("settlement","bank"), settlement_id="test-pay-"+str(i),
                    costs_source=src("complete_costs","accountant"), rights=src("rights","montreal-ai"),
                    contracted_at=f"2026-11-{10+i*3}T10:00:00+00:00",
                    accepted_at=f"2026-11-{10+i*3}T11:00:00+00:00",
                    settled_at=f"2026-11-{10+i*3}T12:00:00+00:00",
                    budget_minor=200, deadline=f"2026-11-{10+i*3}T15:00:00+00:00",
                    collected_minor=500, refunds_minor=0, restricted_minor=0,
                    reserved_obligations_minor=0, costs=costs, elapsed_seconds=3600)
    artifact = next(iter(c["s1"]["artifact_sha256"].values()))
    d1 = delivery(c["outcome"],artifact,1)
    d2 = delivery(c["successor_outcome"],artifact,2)
    def control(accepted, cost):
        return dict(accepted=accepted,cost_minor=cost,elapsed_seconds=7200,source=src("matched_comparison","outside-evaluator"))
    first = {k: control(k!="pre_advance", 180) for k in ("pre_advance","human_conventional","direct_current_ai","other_best")}
    second = {k: control(k!="without_earned_funds",180) for k in ("fresh","ordinary_reuse","without_earned_funds")}
    adv = dict(source=src("advance","publisher",ADVANCE_RECORD), provenance=src("inference_provenance","auditor"),
               published_at=c["source"]["published"]+"T10:00:00+00:00",before_advance_control="pre_advance")
    investment = dict(amount_minor=90,spent_at="2026-11-15T10:00:00+00:00",source=src("earned_investment","bank"),
                      causal_source=src("causal_comparison","outside-evaluator"),from_settlement_id=d1["settlement_id"],
                      included_s2_cost_category="construction")
    flags = dict.fromkeys(("authentic_records","voluntary_acceptance","rights_controlled","complete_costs",
                          "matched_complete_alternatives","causal_earned_funding","causal_inheritance","live_inference","independent_reviewer"),True)
    return dict(schema=SCHEMA,scope="fixture",currency="CAD",campaign_sha256=receipt["campaign_sha256"],
                receipt_sha256=digest(receipt),candidate=c["candidate"],operator="montreal-ai",reviewer="independent-reviewer",
                reviewed_at="2026-11-20T10:00:00+00:00",attestation=flags,evidence=rows,advance=adv,s1=d1,s2=d2,
                comparisons_s1=first,comparisons_s2=second,minimum_advantage_minor=10,investment=investment)

class CloseoutTests(unittest.TestCase):
    def test_signed_fixture_withheld_and_adverse_cases(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            service = WorkflowService(FixtureRuntime(answers()),root/"workspace")
            try:
                manifest = campaign()
                for candidate in manifest["candidates"]:
                    candidate["source"]["evidence_sha256"] = hashlib.sha256(ADVANCE_RECORD).hexdigest()
                ident = register(service,manifest)
                incomplete=run(service,ident,read_only=True)
                self.assertEqual(incomplete["candidates"][0]["s1"]["status"],"not_executed")
                self.assertEqual(len(service.runtime.calls),0)
                receipt=run(service,ident)
                before=len(service.runtime.calls)
                self.assertEqual(receipt,run(service,ident,read_only=True))
                self.assertEqual(before,len(service.runtime.calls))
                packet=build(root,receipt)
                key=Ed25519PrivateKey.generate()
                public=key.public_key().public_bytes(serialization.Encoding.Raw,serialization.PublicFormat.Raw)
                pin=hashlib.sha256(public).hexdigest()
                def verify(p, r=receipt):
                    raw=encoded(p)
                    return review(raw,key.sign(raw),public,pin,r,root)
                result=verify(packet)
                self.assertEqual(result["economic_mvp"],"OPEN_FIXTURE_OR_UNCONFIRMED_INFERENCE")
                self.assertTrue(result["reviewer_signature_verified"])
                self.assertEqual(result["combined_net_minor"],800)
                self.assertEqual(result["combined_available_surplus_minor"],800)
                self.assertEqual(result["controlled_asset_sha256"], [packet["s1"]["artifact_sha256"]])
                self.assertIsNone(result["asset_valuation_minor"])
                self.assertEqual(result["investment_minor"],90)
                reserved = copy.deepcopy(packet)
                reserved["s1"]["reserved_obligations_minor"] = 70
                reserved["s2"]["restricted_minor"] = 30
                self.assertEqual(verify(reserved)["combined_available_surplus_minor"],700)
                marked=copy.deepcopy(packet)
                marked["scope"]="actual"
                self.assertEqual(verify(marked)["economic_mvp"],"OPEN_FIXTURE_OR_UNCONFIRMED_INFERENCE")
                # Even a caller forging live labels in an in-memory receipt cannot
                # make the unsigned API report an authenticated reviewer decision.
                forged_receipt = copy.deepcopy(receipt)
                for arm in ("s1", "s2_inherited"):
                    forged_receipt["candidates"][0][arm]["inference_qualifications"] = ["LIVE_RESPONSE_NOT_INDEPENDENT_VERIFICATION"]
                unsigned_packet = copy.deepcopy(marked)
                unsigned_packet["receipt_sha256"] = digest(forged_receipt)
                unsigned = assess(unsigned_packet, forged_receipt, root)
                self.assertEqual(unsigned["economic_mvp"], "OPEN_UNSIGNED_ATTESTATION")
                self.assertFalse(unsigned["reviewer_signature_verified"])
                unbound = copy.deepcopy(receipt)
                unbound["candidates"][0]["source"]["evidence_sha256"] = None
                unbound_packet = copy.deepcopy(marked)
                unbound_packet["receipt_sha256"] = digest(unbound)
                with self.assertRaises(Exception):
                    verify(unbound_packet, unbound)
                raw=encoded(packet)
                for signature,fingerprint in [(b"x"*64,pin),(key.sign(raw),"0"*64)]:
                    with self.assertRaises(Exception):
                        review(raw,signature,public,fingerprint,receipt,root)
                for change in ("receipt","artifact","cost_unknown","cost_negative","budget","duplicate_settlement",
                               "chronology","incumbent_feasible","direct_tie","earned_funds","unearned","overinvestment",
                               "missing_evidence","false_flag","different_outcome","currency",
                               "advance_date","advance_replacement"):
                    with self.subTest(change=change):
                        p=copy.deepcopy(packet)
                        if change=="receipt": p["receipt_sha256"]="0"*64
                        elif change=="artifact": p["s1"]["artifact_sha256"]="0"*64
                        elif change=="cost_unknown": p["s1"]["costs"]["compute"]=None
                        elif change=="cost_negative": p["s1"]["costs"]["compute"]=-1
                        elif change=="budget": p["s1"]["budget_minor"]=99
                        elif change=="duplicate_settlement": p["s2"]["settlement_id"]=p["s1"]["settlement_id"]
                        elif change=="chronology": p["investment"]["spent_at"]="2026-11-01T10:00:00+00:00"
                        elif change=="incumbent_feasible": p["comparisons_s1"]["pre_advance"]["accepted"]=True
                        elif change=="direct_tie": p["comparisons_s1"]["direct_current_ai"]["cost_minor"]=100
                        elif change=="earned_funds": p["comparisons_s2"]["without_earned_funds"]["accepted"]=True
                        elif change=="unearned": p["investment"]["from_settlement_id"]="not-earnings"
                        elif change=="overinvestment": p["investment"]["amount_minor"]=401
                        elif change=="missing_evidence": p["evidence"].pop()
                        elif change=="false_flag": p["attestation"]["complete_costs"]=False
                        elif change=="different_outcome": p["s2"]["outcome"]=p["s1"]["outcome"]
                        elif change=="currency": p["currency"]="USD"
                        elif change=="advance_date": p["advance"]["published_at"]="2026-01-02T10:00:00+00:00"
                        elif change=="advance_replacement":
                            raw_replacement = b"AUTHORED TEST ONLY: a different advance"
                            (root/"replacement").write_bytes(raw_replacement)
                            row = next(row for row in p["evidence"] if row["id"] == p["advance"]["source"])
                            row["file"] = "replacement"
                            row["sha256"] = hashlib.sha256(raw_replacement).hexdigest()
                        with self.assertRaises(Exception): verify(p)
                failed=copy.deepcopy(receipt)
                failed["candidates"][0]["s2_inherited"]["holdout"]["passed"]=False
                changed=copy.deepcopy(packet)
                changed["receipt_sha256"]=digest(failed)
                with self.assertRaises(Exception): verify(changed,failed)
                (root/packet["evidence"][0]["file"]).write_bytes(b"tamper")
                with self.assertRaises(Exception): verify(packet)
            finally:
                service.close()

if __name__=="__main__":
    unittest.main()
