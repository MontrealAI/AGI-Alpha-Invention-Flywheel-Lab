# SPDX-License-Identifier: Apache-2.0
"""Exercise actual HARNESS services with authored responses, never live economic evidence."""
import copy
import tempfile
import unittest
from pathlib import Path

from bridge.economic_capture import register, run, validate, arm_id
from bridge.workflow_demo import FixtureRuntime, proposal, instrument, specification
from bridge.workflows import WorkflowService

def case(x, gain, offset, expected=None):
    return {"kind": "instrument", "artifact": "affine.json",
            "input": {"x": x, "gain": gain, "offset": offset},
            "expected": {"result": x * gain + offset if expected is None else expected}}

def campaign():
    items = []
    for i in range(3):
        first = specification("First fixture " + str(i))
        successor = specification("Different successor fixture " + str(i), successor=True)
        for spec in (first, successor):
            spec["tool_permissions"] = ["construct_instrument", "run_instrument", "read_artifact"]
        outcome = "Fixture outcome " + str(i)
        items.append({"id": "fixture-" + str(i), "outcome": outcome,
                      "successor_outcome": "Fixture successor " + str(i),
                      "source": {"url": "https://example.org/fixture", "version": "authored",
                                 "published": "2026-01-01", "claim": "Synthetic wiring test only.", "evidence_sha256": None},
                      "obstruction": "Authored test; no empirical obstruction.",
                      "missing_means": "Affine fixture.", "incumbent_description": "Ordinary exact arithmetic.",
                      "first": first, "successor": successor,
                      "first_holdout": [case(41+i, 3, 5), case(0, 5, 18+i)],
                      "successor_holdout": [case(17+i, 4, 10), case(9, 7, 13+i)],
                      "incumbent_first": {"affine.json": instrument()},
                      "incumbent_successor": {"affine.json": instrument()},
                      "market": {"desired_result": outcome, "acceptance": "Fixture only", "currency": "CAD",
                                 "commercial_records": [{"id": "claimed", "stage": "earned", "amount_minor": 100,
                                                         "evidence_reference": "Authored, not verified"}]}})
    return {"schema": "frontier-economic-capture/v1", "as_of": "2026-11-29",
            "beneficiary": "Authored test only", "candidates": items}

def answers(n=9):
    return [x for _ in range(n) for x in (proposal(), {"verdict": "accept", "feedback": "Check fixture."})]

class CaptureTests(unittest.TestCase):
    def test_canonical_construction_successor_and_resume(self):
        with tempfile.TemporaryDirectory() as tmp:
            runtime = FixtureRuntime(answers())
            service = WorkflowService(runtime, Path(tmp))
            try:
                ident = register(service, campaign())
                result = run(service, ident)
                for c in result["candidates"]:
                    self.assertEqual(c["s1"]["status"], "complete")
                    self.assertTrue(c["s1"]["holdout"]["passed"])
                    self.assertTrue(c["s2_fresh"]["holdout"]["passed"])
                    self.assertTrue(c["s2_inherited"]["holdout"]["passed"])
                    self.assertEqual(c["s2_inherited"]["inherited_from"], c["s1"]["id"])
                    self.assertTrue(c["ordinary_reuse_s2"]["passed"])
                    self.assertEqual(c["decision"], "CONTROL_ALSO_ACCEPTS_COST_ADVANTAGE_UNKNOWN")
                    self.assertEqual(c["commercial_plan"]["commercial_validation"], "NOT_ESTABLISHED")
                self.assertEqual(result["economic_mvp"], "OPEN")
                self.assertIsNone(result["verified_earned_revenue_minor"])
                self.assertEqual(len(result["graph"]), 9)
                count = len(runtime.calls)
                self.assertGreater(count, 0)
            finally:
                service.close()
            reopened = WorkflowService(FixtureRuntime([]), Path(tmp))
            try:
                self.assertEqual(run(reopened, ident), result)
                self.assertEqual(len(reopened.runtime.calls), 0)
            finally:
                reopened.close()

    def test_holdout_refusal_preserves_other_candidates(self):
        manifest = campaign()
        manifest["candidates"][0]["first_holdout"][0]["expected"]["result"] += 1
        with tempfile.TemporaryDirectory() as tmp:
            service = WorkflowService(FixtureRuntime(answers(7)), Path(tmp))
            try:
                result = run(service, register(service, manifest))
                first = result["candidates"][0]
                self.assertEqual(first["decision"], "REJECT_CONSTRUCTION_OR_HOLDOUT")
                self.assertNotIn("s2_inherited", first)
                self.assertTrue(result["candidates"][1]["s2_inherited"]["holdout"]["passed"])
            finally:
                service.close()

    def test_explicit_resume(self):
        with tempfile.TemporaryDirectory() as tmp:
            runtime = FixtureRuntime(answers())
            service = WorkflowService(runtime, Path(tmp))
            try:
                manifest = campaign()
                ident = register(service, manifest)
                # Use canonical creation with the exact deterministic campaign arm identity.
                from bridge.economic_capture import frozen_spec
                first = arm_id(ident, "fixture-0", "s1")
                service.create(frozen_spec(manifest["candidates"][0]["first"]), _identity=first)
                service.pause(first)
                result = run(service, ident)
                self.assertEqual(result["candidates"][0]["decision"], "HOLD_INTERRUPTED")
                self.assertEqual(service.get(first)["model_calls"], 0)
                result = run(service, ident, resume=True)
                self.assertTrue(result["candidates"][0]["s1"]["holdout"]["passed"])
            finally:
                service.close()

    def test_reject_overlap_inheritance_remote_and_duplicate(self):
        for change in ("overlap", "inheritance", "remote", "duplicate"):
            with self.subTest(change=change):
                m = campaign()
                c = m["candidates"][0]
                if change == "overlap":
                    c["first_holdout"] = copy.deepcopy(c["first"]["acceptance"])
                elif change == "inheritance":
                    c["first"]["inherited_capability"] = "wf_" + "0"*24
                elif change == "remote":
                    c["first"]["local_only"] = False
                else:
                    m["candidates"][1]["id"] = c["id"]
                with self.assertRaises(Exception):
                    validate(m)

    def test_reject_numerically_identical_holdouts(self):
        for change in ("development_as_float", "duplicate_as_float", "negative_zero"):
            with self.subTest(change=change):
                m = campaign()
                c = m["candidates"][0]
                if change == "development_as_float":
                    c["first_holdout"] = copy.deepcopy(c["first"]["acceptance"])
                    for row in c["first_holdout"]:
                        row["input"] = {key: float(value) for key, value in row["input"].items()}
                elif change == "duplicate_as_float":
                    c["first_holdout"][1] = copy.deepcopy(c["first_holdout"][0])
                    c["first_holdout"][1]["input"] = {
                        key: float(value) for key, value in c["first_holdout"][1]["input"].items()}
                else:
                    c["first_holdout"][0] = copy.deepcopy(c["first"]["acceptance"][1])
                    c["first_holdout"][0]["input"]["x"] = -0.0
                with self.assertRaises(Exception):
                    validate(m)

    def test_frozen_manifest_tamper(self):
        with tempfile.TemporaryDirectory() as tmp:
            service = WorkflowService(FixtureRuntime([]), Path(tmp))
            try:
                ident = register(service, campaign())
                path = Path(tmp) / "economic-capture" / ident / "manifest.json"
                path.write_bytes(path.read_bytes() + b" ")
                with self.assertRaises(Exception):
                    run(service, ident)
                self.assertEqual(len(service.runtime.calls), 0)
            finally:
                service.close()

if __name__ == "__main__":
    unittest.main()
