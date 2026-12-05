#!/usr/bin/env python3
"""307: source-pinned producer-only repair proposal; no release/evaluator change.

The old verifier's exact preflight is extracted below from blob
37f0e87ab812abea1390c593e5dcdac19ee1f446.  Tests exercise only that
structural preflight, not live inference, full reconciliation, or release.
The full producer patch can be emitted against the pinned source.
"""
import argparse
import ast
import hashlib
from pathlib import Path
import tempfile
import unittest

PRODUCER_BLOB = "cef4d793f49c8ddcb98c251d23cd4693e2fe5b17"
VERIFIER_BLOB = "37f0e87ab812abea1390c593e5dcdac19ee1f446"
PRODUCT = Path("products/alpha-genesis-harness/scripts")
SCOPES_SOURCE = "WORKSHOP_SCOPES = {'vertical': {'foundry': 18, 'foundry-fresh': 6, 'arrangement': 10, 'custom': 4},\n                   'contrast': {'contrast': 9}}\n"
GATE_SOURCE = "def validate_workshop_provenance(record, files, content):\n    commands = [item for item in record['commands'] if Path(item['entrypoint']).name == 'qualify_workshop.py']\n    if (record.get('workshop_scopes') != dict.fromkeys(WORKSHOP_SCOPES, True)\n            or len(commands) != len(WORKSHOP_SCOPES)\n            or any(item['returncode'] != 0 or item['timed_out'] is not False for item in commands)):\n        raise ValueError('Workshop PASS requires both successful live qualification commands')\n    return True\n"
GATE = {"Path": Path}
exec(SCOPES_SOURCE + GATE_SOURCE, GATE)

HELPERS = '''def _record_workshop_command(record, scope, command):
    # Keep actual command outcome and resources in both the scope-specific
    # inventory and the complete chronological inventory. Quote replay is
    # a separate optional experiment, not one of the two required scopes.
    if scope not in ("vertical", "contrast", "quote"):
        raise ValueError("UNKNOWN_WORKSHOP_SCOPE")
    row = dict(command, workshop_scope=scope)
    core = record.setdefault("commands", [])
    optional = record.setdefault("optional_workshop_commands", [])
    if any(item.get("workshop_scope") == scope for item in core + optional):
        raise ValueError("DUPLICATE_WORKSHOP_SCOPE")
    (optional if scope == "quote" else core).append(row)


def _record_workshop_results(record, results):
    if set(results) != {"vertical", "contrast", "quote"} or any(type(v) is not bool for v in results.values()):
        raise ValueError("WORKSHOP_SCOPE_RESULTS_CHANGED")
    record["workshop_all_scopes"] = dict(results)
    record["workshop_scopes"] = {scope: results[scope] for scope in ("vertical", "contrast")}
    record["qualifications"]["workshop"] = "PASS" if results["vertical"] and results["contrast"] else "FAIL"
    record["quote_workshop_replay"] = "PASS" if results["quote"] else "FAIL"


def _record_complete_commands(record):
    record["all_commands"] = record["commands"] + record.get("optional_workshop_commands", [])
    record["commands_scope"] = "Legacy reconciliation inventory; optional quote workshop command retained separately and in all_commands. Resource accounting must use all_commands."


'''
NS = {}
exec(HELPERS, NS)
record_command = NS["_record_workshop_command"]
record_results = NS["_record_workshop_results"]
record_complete = NS["_record_complete_commands"]


def git_blob(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError("SOURCE_ANCHOR_CHANGED")
    return text.replace(old, new, 1)


def candidate(root):
    producer = (root / PRODUCT / "qualify_hosted_local.py").read_bytes()
    verifier = (root / PRODUCT / "reconcile_release_evidence.py").read_bytes()
    if git_blob(producer) != PRODUCER_BLOB or git_blob(verifier) != VERIFIER_BLOB:
        raise ValueError("PINNED_SOURCE_CHANGED")
    original = producer.decode()
    exact_gate = verifier.decode()
    if (SCOPES_SOURCE not in exact_gate or GATE_SOURCE.rsplit("    return True", 1)[0] not in exact_gate):
        raise ValueError("PREFLIGHT_SOURCE_CHANGED")
    revised = replace_once(original, "def release_qualification(record):", HELPERS + "def release_qualification(record):")
    revised = replace_once(revised, "            record['commands'].append(workshop_run)", "            _record_workshop_command(record, scope, workshop_run)")
    revised = replace_once(revised, """        record['workshop_scopes'] = workshop_results
        record['qualifications']['workshop'] = 'PASS' if workshop_results['vertical'] and workshop_results['contrast'] else 'FAIL'
        record['quote_workshop_replay'] = 'PASS' if workshop_results['quote'] else 'FAIL'""", "        _record_workshop_results(record, workshop_results)")
    revised = replace_once(revised, "        record['release_qualification'] = release_qualification(record)", "        _record_complete_commands(record)\n        record['release_qualification'] = release_qualification(record)")
    compile(revised, "qualify_hosted_local.py", "exec")
    def release_ast(text):
        return ast.dump(next(n for n in ast.parse(text).body if isinstance(n, ast.FunctionDef) and n.name == "release_qualification"))
    if release_ast(original) != release_ast(revised):
        raise ValueError("RELEASE_AUTHORITY_CHANGED")
    return revised


def command(code=0, timeout=False):
    return dict(entrypoint="scripts/qualify_workshop.py", returncode=code, timed_out=timeout, deadline_seconds=8100, wall_seconds=12.5)


def make_record(quote=True, vertical=True, contrast=True, quote_timeout=False):
    r = {"commands": [], "qualifications": {}}
    values = dict(vertical=vertical, contrast=contrast, quote=quote)
    for scope, success in values.items():
        record_command(r, scope, command(0 if success else 1, scope == "quote" and quote_timeout))
    record_results(r, values)
    record_complete(r)
    return r


class Test307(unittest.TestCase):
    def gate(self, r):
        return GATE["validate_workshop_provenance"](r, {}, {})
    def test_01_original_three_scope_receipt_refused_even_when_all_succeed(self):
        r = dict(workshop_scopes=dict(vertical=True, contrast=True, quote=True), commands=[command() for _ in range(3)])
        with self.assertRaisesRegex(ValueError, "both successful"):
            self.gate(r)
    def test_02_original_two_scope_control(self):
        self.assertTrue(self.gate(dict(workshop_scopes=dict(vertical=True, contrast=True), commands=[command(),command()])))
    def test_03_optional_pass_retained_not_promoted(self):
        r = make_record()
        self.assertTrue(self.gate(r))
        self.assertEqual(r["quote_workshop_replay"], "PASS")
        self.assertEqual(r["all_commands"], r["commands"] + r["optional_workshop_commands"])
        self.assertEqual([x["workshop_scope"] for x in r["all_commands"]], ["vertical","contrast","quote"])
    def test_04_optional_failure_and_timeout_retained(self):
        for timed_out in (False,True):
            r = make_record(quote=False, quote_timeout=timed_out)
            self.assertTrue(self.gate(r))
            self.assertEqual(r["quote_workshop_replay"], "FAIL")
            self.assertEqual(r["all_commands"][-1]["returncode"], 1)
            self.assertIs(r["all_commands"][-1]["timed_out"], timed_out)
            self.assertFalse(r["workshop_all_scopes"]["quote"])
    def test_05_mandatory_failures_not_hidden(self):
        for scope in ("vertical","contrast"):
            r = make_record(**{scope:False})
            self.assertEqual(r["qualifications"]["workshop"],"FAIL")
            with self.assertRaises(ValueError):
                self.gate(r)
    def test_06_missing_or_unknown_scope_refused(self):
        for results in (dict(vertical=True,contrast=True),dict(vertical=True,contrast=True,quote=True,unknown=True)):
            with self.assertRaises(ValueError):
                record_results({"qualifications": {}},results)
        with self.assertRaises(ValueError):
            record_command({}, "unknown", command())
    def test_07_duplicate_command_refused(self):
        r = make_record()
        for scope in ("vertical","contrast","quote"):
            with self.assertRaises(ValueError):
                record_command(r,scope,command())
    def test_08_missing_required_command_refused(self):
        r = make_record()
        r["commands"].pop()
        with self.assertRaises(ValueError):
            self.gate(r)
    def test_09_mandatory_timeout_refused(self):
        r = make_record()
        r["commands"][0]["timed_out"] = True
        with self.assertRaises(ValueError):
            self.gate(r)
    def test_10_source_guard(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            (root/PRODUCT).mkdir(parents=True)
            (root/PRODUCT/"qualify_hosted_local.py").write_text("tampered")
            (root/PRODUCT/"reconcile_release_evidence.py").write_text("tampered")
            with self.assertRaisesRegex(ValueError,"PINNED_SOURCE_CHANGED"):
                candidate(root)



class Test308FullReconciliation(unittest.TestCase):
    """Synthetic receipt association only; real unchanged full reconciler.

    Uses the upstream fixture's successful mandatory bundle construction, then
    changes receipt framing using the generated producer candidate's actual
    helpers. No live model or financial execution is claimed.
    """
    def setUp(self):
        import sys
        root = Path(__file__).resolve().parents[2]
        product = root / "products/alpha-genesis-harness"
        fixture_path = product / "tests/test_release_reconciliation.py"
        if git_blob(fixture_path.read_bytes()) != "013b55087e8f49e3da4742ec76c2231eadaaff38":
            self.fail("UPSTREAM_FIXTURE_CHANGED")
        sys.path.insert(0, str(product / "tests"))
        self.addCleanup(sys.path.remove, str(product / "tests"))
        import test_release_reconciliation as upstream
        self.reconcile = upstream.reconcile
        self.f = upstream.ReconciliationTests()
        self.f.setUp()
        self.addCleanup(self.f.doCleanups)
        # Capture the exact upstream positive fixture without replacing
        # its verifier: its first rows() call really executes reconcile().
        original_rows = self.f.rows
        snapshots = []
        def capture_positive():
            import copy
            if not snapshots:
                snapshots.append((self.f.args.live_receipt.read_bytes(),
                                  copy.deepcopy(self.f.live_files)))
            return original_rows()
        self.f.rows = capture_positive
        self.f.test_workshop_receipts_reconcile_and_refuse_stale_source()
        self.f.rows = original_rows
        self.assertEqual(len(snapshots), 1)
        import json
        raw, self.f.live_files = snapshots[0]
        self.live = json.loads(raw)
        # Execute only the three extracted functions from the source-bound
        # generated producer. The real verifier and fixture stay untouched.
        wanted = {"_record_workshop_command", "_record_workshop_results",
                  "_record_complete_commands"}
        nodes = [n for n in ast.parse(candidate(root)).body
                 if isinstance(n, ast.FunctionDef) and n.name in wanted]
        self.assertEqual({n.name for n in nodes}, wanted)
        self.helpers = {}
        exec(compile(ast.Module(body=nodes, type_ignores=[]),
                     "exact-candidate-helpers", "exec"), self.helpers)

    def project(self, quote=True, timeout=False):
        import json
        rec = self.live
        rec["commands"] = [row for row in rec["commands"]
                           if Path(row["entrypoint"]).name != "qualify_workshop.py"]
        for scope in ("vertical", "contrast", "quote"):
            ok = scope != "quote" or quote
            self.helpers["_record_workshop_command"](
                rec, scope, command(0 if ok else 1, scope == "quote" and timeout))
        self.helpers["_record_workshop_results"](
            rec, dict(vertical=True, contrast=True, quote=quote))
        self.helpers["_record_complete_commands"](rec)
        # Explicitly synthetic optional raw receipt; not a qualified quote.
        self.f.live_files["WORKSHOP-QUOTE-QUALIFICATION.json"] = json.dumps(
            {"scope": "quote", "status": "PASS" if quote else "FAIL",
             "synthetic_fixture_only": True}).encode()
        self.f.write_live(rec)

    def rows(self):
        return self.f.rows()[0]

    def test_full_positive_optional_success(self):
        self.project()
        self.assertEqual(self.rows()["W1"]["status"], "PASS")
        self.assertEqual(self.live["quote_workshop_replay"], "PASS")
        self.assertEqual(len(self.live["all_commands"]), len(self.live["commands"]) + 1)

    def test_full_optional_timeout_retained(self):
        self.project(quote=False, timeout=True)
        self.assertEqual(self.rows()["W1"]["status"], "PASS")
        self.assertEqual(self.live["quote_workshop_replay"], "FAIL")
        self.assertTrue(self.live["all_commands"][-1]["timed_out"])
        self.assertEqual(self.live["all_commands"][-1]["returncode"], 1)
        self.assertEqual(sum(r.get("wall_seconds", 0) for r in self.live["all_commands"]),
                         sum(r.get("wall_seconds", 0) for r in self.live["commands"]) + 12.5)

    def test_original_three_scope_full_rejection(self):
        self.live["workshop_scopes"]["quote"] = True
        self.live["commands"].append(command())
        self.f.write_live(self.live)
        with self.assertRaisesRegex(ValueError, "both successful"):
            self.rows()

    def test_full_missing_mandatory_bundle(self):
        self.project()
        del self.f.live_files["workshop/contrast.zip"]
        self.f.write_live(self.live)
        with self.assertRaisesRegex(ValueError, "exact replay bundle"):
            self.rows()

    def test_full_mandatory_bundle_mutation(self):
        self.project()
        self.f.live_files["workshop/contrast.zip"] += b"tampered"
        self.f.write_live(self.live)
        with self.assertRaisesRegex(ValueError, "exact replay bundle"):
            self.rows()

    def test_full_mandatory_command_timeout(self):
        self.project()
        for row in self.live["commands"]:
            if row.get("workshop_scope") == "contrast":
                row["timed_out"] = True
        self.f.write_live(self.live)
        with self.assertRaisesRegex(ValueError, "both successful"):
            self.rows()

    def test_full_mandatory_source_tampering(self):
        import json
        self.project()
        name = "WORKSHOP-CONTRAST-QUALIFICATION.json"
        receipt = json.loads(self.f.live_files[name])
        receipt["sources_sha256"]["server.py"] = "a" * 64
        self.f.live_files[name] = json.dumps(receipt).encode()
        self.f.write_live(self.live)
        with self.assertRaisesRegex(ValueError, "Evidence source hash differs"):
            self.rows()


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--repo", type=Path)
    p.add_argument("--candidate", type=Path)
    args = p.parse_args()
    if (args.repo is None) != (args.candidate is None):
        p.error("--repo and --candidate must be supplied together")
    if args.repo:
        data=candidate(args.repo).encode()
        # Never overwrite or apply a source/owner file.
        with args.candidate.open("xb") as out:
            out.write(data)
        print("Candidate SHA256:", hashlib.sha256(data).hexdigest())
    suite=unittest.TestSuite([unittest.defaultTestLoader.loadTestsFromTestCase(cls) for cls in (Test307, Test308FullReconciliation)])
    result=unittest.TextTestRunner(verbosity=2).run(suite)
    raise SystemExit(not result.wasSuccessful())
