"""Owner-isolated native candidate qualification, registered before execution.

No live account or owner branch is accessed. The two unchanged 302 assertions
run with the canonical engine/verifier against disposable test-owned copies.
303 patch bytes and 302 test bytes are exact immutable Git blobs. No repair is
made to the outer checkout. Historical failed CI 46103855425 remains failed.
Candidate qualification is not release, integration, commerce or custody.
"""
import hashlib
import json
import os
from pathlib import Path
import resource
import shutil
import subprocess
import sys
import tempfile
import time
import unittest

ROOT = Path(__file__).resolve().parents[1]
ORIGINAL_RUNNER_BLOB = "02aebd24b9c1dc1e2d4bea40f387acbf1312829e"
PATCH_BLOB = "c059556a991ae678de08688ae9a9fb81a92b1f86"
REGRESSION_BLOB = "680d31912849df8fbe286dcd8cb8c10781ac42ce"
PATCH = "diff --git a/connected_enterprise/runner.py b/connected_enterprise/runner.py\n--- a/connected_enterprise/runner.py\n+++ b/connected_enterprise/runner.py\n@@ -547,59 +547,93 @@\n-def comparison(output,control=None,candidate=None):\n-    output=Path(output).resolve();f=read_freeze(output)\n-    control=control or f['protocol']['control_arm'];candidate=candidate or f['protocol']['candidate_arm']\n-    if control==candidate or control not in f['protocol']['arms'] or candidate not in f['protocol']['arms']:\n-        raise ValueError('DISTINCT_REGISTERED_COMPARISON_ARMS_REQUIRED')\n-    checked=audit_output(output)\n-    if not checked['accepted']:raise ValueError('ACCEPTED_NATIVE_AND_OPERATING_AUDIT_REQUIRED')\n-    from .scale import compare\n-    results=[json.loads((output/'worlds'/task['id']/'RESULT.json').read_text()) for task in tasks(f['protocol']) if task['arm'] in {control,candidate}]\n-    result=compare(results,baseline=control,candidate=candidate)\n-    result.update(source_sha256=f['source']['sha256'],frozen_sha256=f['sha256'],audit=checked,\n-                  evidence_role=f['protocol'].get('evidence_role','reproduction'),funding_authority=False)\n-    return result\n-\n-def _service_manifest(manifest,configs):\n-    from .registration import native_engine\n-    engine=native_engine(configs);selected=copy.deepcopy(manifest)\n-    selected.pop('native_engine',None)\n-    if engine!='legacy-permanent-v1':selected['native_engine']=engine\n-    return selected\n-\n-\n-def audit_output(output):\n-    output=Path(output).resolve();f=read_freeze(output);manifest=json.loads((output/'SERVICES.json').read_text());receipts=[];items=[];results=[]\n-    from .verify import audit\n-    from .scale import analyze\n-    from adaptive_enterprise.runner import _validate_manifest_origin\n-    if manifest!=_service_manifest(manifest,f['configs']):raise ValueError('SOURCE_BOUND_SERVICE_MANIFEST_ENGINE_CHANGED')\n-    origin_manifest=copy.deepcopy(manifest);origin_manifest.pop('native_engine',None)\n-    cohort=_validate_manifest_origin({'protocol':{'service_cohort_seed':f['protocol']['service_cohort_seed']}},origin_manifest,output/'source')\n-    stored=json.loads((output/'REPORT.json').read_text());indices=stored.get('worlds_index',[])\n-    expected_tasks=tasks(f['protocol'])\n-    if len(indices)!=len(expected_tasks):raise ValueError('REGISTERED_WORLD_INDEX_REQUIRED')\n-    for task,index in zip(expected_tasks,indices):\n-        directory=output/'worlds'/task['id'];result=json.loads((directory/'RESULT.json').read_text())\n-        if any(result[k]!=task[k] for k in ['seed','case','arm']) or result['config']!=task_config(f,task) or result['source']!=f['source'] or not result['complete']:raise ValueError('WORLD_CONFIGURATION_OR_TASK_CHANGED')\n-        if index['task']!=task or index['result_sha256']!=digest(result) or type(index['cpu_seconds']) not in {int,float} or index['cpu_seconds']<0:raise ValueError('WORLD_RESULT_INDEX_BINDING_CHANGED')\n-        checked=audit(output/'source',manifest,result);growth=analyze(result)\n-        if json.loads((directory/'GROWTH.json').read_text())!=growth:raise ValueError('GROWTH_REPORT_NOT_REDERIVED_FROM_NATIVE_RECORDS')\n-        if json.loads((directory/'AUDIT.json').read_text())!=checked:raise ValueError('WORLD_AUDIT_RECEIPT_CHANGED')\n-        receipts.append(checked);results.append(result);items.append({'task':task,'result':brief(result),'result_sha256':digest(result),'audit':checked,'growth':growth,'cpu_seconds':index['cpu_seconds']})\n-    expected_report=_summary(f,items,results)\n-    if stored!=expected_report:raise ValueError('TOP_LEVEL_COMMERCIAL_REPORT_CHANGED')\n-    complete={'source_sha256':f['source']['sha256'],'report_sha256':digest(expected_report),'worlds':len(items)}\n-    if json.loads((output/'COMPLETE.json').read_text())!=complete:raise ValueError('COMPLETION_RECEIPT_CHANGED')\n-    receipt={'schema':'agi-alpha/connected014-package-audit/v1','source_sha256':f['source']['sha256'],'worlds':len(receipts),'accepted':all(r['accepted'] for r in receipts),'scope':'NATIVE_FINANCE_AND_OPERATING_SEMANTICS_WITH_ARTIFACT_REEXECUTION_AND_REPORT_REDERIVATION','service_cohort':cohort,'simulation_keys_required':False,'resource_cpu_metadata':'Command resource observations retained, not independently reproduced timing measurements'};write(output/'PACKAGE_AUDIT.json',receipt);return receipt\n-\n-def package(output,archive):\n-    output=Path(output).resolve();archive=Path(archive).resolve();read_freeze(output)\n-    checked=audit_output(output)\n-    if not checked['accepted']:raise ValueError('ACCEPTED_COMPLETE_PACKAGE_AUDIT_REQUIRED')\n-    if archive.exists() or output in archive.parents:raise ValueError('NEW_ARCHIVE_OUTSIDE_OUTPUT_REQUIRED')\n-    with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:\n-        for p in sorted(output.rglob('*')):\n-            if not p.is_file() or p.is_symlink() or p.name.endswith('.adaptive-simulation-key') or p.suffix in {'.sqlite','-wal','-shm'} or '__pycache__' in p.parts or p.name in {'WORKER.lock','RUN.lock'}:continue\n-            if '.sqlite' in p.name:continue\n-            z.write(p,p.relative_to(output).as_posix())\n-    return {'bytes':archive.stat().st_size,'sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'scope':'KEY_FREE_AUDIT_AND_FRESH_REPRODUCTION_NOT_ACCOUNT_TAKEOVER'}\n-\n+def comparison(output,control=None,candidate=None):\n+    output=Path(output).resolve();f=read_freeze(output)\n+    control=control or f['protocol']['control_arm'];candidate=candidate or f['protocol']['candidate_arm']\n+    if control==candidate or control not in f['protocol']['arms'] or candidate not in f['protocol']['arms']:\n+        raise ValueError('DISTINCT_REGISTERED_COMPARISON_ARMS_REQUIRED')\n+    audited_f, audited_results, _, checked = _audited_snapshot(output)\n+    if audited_f != f:raise ValueError('FROZEN_COMPARISON_CHANGED_DURING_AUDIT')\n+    if not checked['accepted']:raise ValueError('ACCEPTED_NATIVE_AND_OPERATING_AUDIT_REQUIRED')\n+    from .scale import compare\n+    results=[result for result in audited_results if result['arm'] in {control,candidate}]\n+    result=compare(results,baseline=control,candidate=candidate)\n+    result.update(source_sha256=f['source']['sha256'],frozen_sha256=f['sha256'],audit=checked,\n+                  evidence_role=f['protocol'].get('evidence_role','reproduction'),funding_authority=False)\n+    return result\n+\n+def _service_manifest(manifest,configs):\n+    from .registration import native_engine\n+    engine=native_engine(configs);selected=copy.deepcopy(manifest)\n+    selected.pop('native_engine',None)\n+    if engine!='legacy-permanent-v1':selected['native_engine']=engine\n+    return selected\n+\n+\n+def _audited_snapshot(output):\n+    # The verified objects, not subsequently reread mutable files, are the evidence.\n+    output=Path(output).resolve();f=read_freeze(output);manifest=json.loads((output/'SERVICES.json').read_text());receipts=[];items=[];results=[]\n+    from .verify import audit\n+    from .scale import analyze\n+    from adaptive_enterprise.runner import _validate_manifest_origin\n+    if manifest!=_service_manifest(manifest,f['configs']):raise ValueError('SOURCE_BOUND_SERVICE_MANIFEST_ENGINE_CHANGED')\n+    origin_manifest=copy.deepcopy(manifest);origin_manifest.pop('native_engine',None)\n+    cohort=_validate_manifest_origin({'protocol':{'service_cohort_seed':f['protocol']['service_cohort_seed']}},origin_manifest,output/'source')\n+    stored=json.loads((output/'REPORT.json').read_text());indices=stored.get('worlds_index',[])\n+    expected_tasks=tasks(f['protocol'])\n+    if len(indices)!=len(expected_tasks):raise ValueError('REGISTERED_WORLD_INDEX_REQUIRED')\n+    for task,index in zip(expected_tasks,indices):\n+        directory=output/'worlds'/task['id'];result=json.loads((directory/'RESULT.json').read_text())\n+        if any(result[k]!=task[k] for k in ['seed','case','arm']) or result['config']!=task_config(f,task) or result['source']!=f['source'] or not result['complete']:raise ValueError('WORLD_CONFIGURATION_OR_TASK_CHANGED')\n+        if index['task']!=task or index['result_sha256']!=digest(result) or type(index['cpu_seconds']) not in {int,float} or index['cpu_seconds']<0:raise ValueError('WORLD_RESULT_INDEX_BINDING_CHANGED')\n+        checked=audit(output/'source',manifest,result);growth=analyze(result)\n+        if json.loads((directory/'GROWTH.json').read_text())!=growth:raise ValueError('GROWTH_REPORT_NOT_REDERIVED_FROM_NATIVE_RECORDS')\n+        if json.loads((directory/'AUDIT.json').read_text())!=checked:raise ValueError('WORLD_AUDIT_RECEIPT_CHANGED')\n+        receipts.append(checked);results.append(result);items.append({'task':task,'result':brief(result),'result_sha256':digest(result),'audit':checked,'growth':growth,'cpu_seconds':index['cpu_seconds']})\n+    expected_report=_summary(f,items,results)\n+    if stored!=expected_report:raise ValueError('TOP_LEVEL_COMMERCIAL_REPORT_CHANGED')\n+    complete={'source_sha256':f['source']['sha256'],'report_sha256':digest(expected_report),'worlds':len(items)}\n+    if json.loads((output/'COMPLETE.json').read_text())!=complete:raise ValueError('COMPLETION_RECEIPT_CHANGED')\n+    receipt={'schema':'agi-alpha/connected014-package-audit/v1','source_sha256':f['source']['sha256'],'worlds':len(receipts),'accepted':all(r['accepted'] for r in receipts),'scope':'NATIVE_FINANCE_AND_OPERATING_SEMANTICS_WITH_ARTIFACT_REEXECUTION_AND_REPORT_REDERIVATION','service_cohort':cohort,'simulation_keys_required':False,'resource_cpu_metadata':'Command resource observations retained, not independently reproduced timing measurements'};write(output/'PACKAGE_AUDIT.json',receipt);return f,results,expected_report,receipt\n+\n+\n+def audit_output(output):\n+    return _audited_snapshot(output)[3]\n+\n+\n+def package(output,archive):\n+    import tempfile\n+    output=Path(output).resolve();archive=Path(archive).resolve()\n+    if archive.exists() or output in archive.parents:raise ValueError('NEW_ARCHIVE_OUTSIDE_OUTPUT_REQUIRED')\n+    f,_,report,checked=_audited_snapshot(output)\n+    if not checked['accepted']:raise ValueError('ACCEPTED_COMPLETE_PACKAGE_AUDIT_REQUIRED')\n+    # Keep staging private and on the destination filesystem. No publication\n+    # until the exact extracted archive has passed its own frozen-source audit.\n+    with tempfile.TemporaryDirectory(prefix='.connected-package-',dir=archive.parent,\n+                                     ignore_cleanup_errors=True) as tmp:\n+        tmp=Path(tmp);candidate=tmp/'candidate.zip';extracted=tmp/'extracted'\n+        with zipfile.ZipFile(candidate,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:\n+            for p in sorted(output.rglob('*')):\n+                if not p.is_file() or p.is_symlink() or p.name.endswith('.adaptive-simulation-key') or p.suffix in {'.sqlite','-wal','-shm'} or '__pycache__' in p.parts or p.name in {'WORKER.lock','RUN.lock'}:continue\n+                if '.sqlite' in p.name:continue\n+                z.write(p,p.relative_to(output).as_posix())\n+        with zipfile.ZipFile(candidate) as z:\n+            if z.testzip() is not None:raise ValueError('STAGED_ARCHIVE_CRC_FAILED')\n+            z.extractall(extracted)\n+        if read_freeze(extracted)!=f or digest(strict_json((extracted/'REPORT.json').read_bytes()))!=digest(report):\n+            raise ValueError('STAGED_PACKAGE_AUDITED_IDENTITY_CHANGED')\n+        code=(\"import sys,json; sys.path.insert(0,sys.argv[1]); \"\n+              \"from connected_enterprise.runner import audit_output; \"\n+              \"print(json.dumps(audit_output(sys.argv[2]),sort_keys=True))\")\n+        run=subprocess.run([sys.executable,'-I','-B','-c',code,str(extracted/'source'),str(extracted)],\n+                           cwd=extracted/'source',capture_output=True)\n+        if run.returncode!=0:raise ValueError('STAGED_PACKAGE_INDEPENDENT_AUDIT_FAILED')\n+        if strict_json(run.stdout)!=checked:\n+            raise ValueError('STAGED_PACKAGE_AUDIT_RECEIPT_CHANGED')\n+        h=hashlib.sha256()\n+        with candidate.open('rb') as stream:\n+            for chunk in iter(lambda:stream.read(1024*1024),b''):h.update(chunk)\n+            os.fsync(stream.fileno())\n+        result={'bytes':candidate.stat().st_size,'sha256':h.hexdigest(),'scope':'KEY_FREE_AUDIT_AND_FRESH_REPRODUCTION_NOT_ACCOUNT_TAKEOVER'}\n+        # Link is atomic and create-only: a racing existing destination is not\n+        # overwritten. No rejected or partly written archive is published.\n+        os.link(candidate,archive)\n+    return result\n+\n"
REGRESSION = "\"\"\"Canonical CLI audit-to-use regression; test-owned fixture, never owner custody.\n\nBoth adversarial tests assert the safety invariant, not the historical failure.\nAn unchanged release is expected to fail until the integration owner repairs it.\n\"\"\"\nimport json\nimport os\nfrom pathlib import Path\nimport shutil\nimport subprocess\nimport sys\nimport tempfile\nimport unittest\nimport zipfile\nimport resource\nimport time\n\nROOT = Path(__file__).resolve().parents[1]\nDELTA = 123456789\n# Executed only in a disposable public-copy test. No source changes, no signer,\n# no mocked audit/scale/ledger. Interpose immediately after audit receipt write.\nHOOK = r'''\nfrom pathlib import Path\nimport json\nfrom connected_enterprise import runner\noriginal_write = runner.write\ndef after_receipt(path, value):\n    original_write(path, value)\n    p = Path(path)\n    if p.name != 'PACKAGE_AUDIT.json' or not value.get('accepted'):\n        return\n    for q in sorted((p.parent / 'worlds').glob('*/RESULT.json')):\n        row = json.loads(q.read_text())\n        if row['arm'] == 'growth':\n            row['owned_account']['ledger']['summary']['profit'] += 123456789\n            q.write_text(json.dumps(row))\n            print('TEST_PUBLIC_COPY_MUTATION_AFTER_ACCEPTED_AUDIT', file=__import__('sys').stderr)\n            return\n    raise AssertionError('TEST_GROWTH_ARM_REQUIRED')\nrunner.write = after_receipt\n'''\n# Comparison uses the actual frozen-source child. Inject the hook into that\n# child, leaving dispatch, source verification, native audit and compare intact.\nDRIVER = r'''\nimport subprocess, sys\nfrom connected_enterprise import runner\nhook = sys.argv[1]\ncommand = sys.argv[2]\nargs = sys.argv[3:]\nif command == 'comparison':\n    original_call = subprocess.call\n    def child(argv, *a, **kw):\n        assert argv[1] == '-c' and 'runner import comparison' in argv[2]\n        return original_call([*argv[:2], hook + '\\n' + argv[2], *argv[3:]], *a, **kw)\n    runner.subprocess.call = child\nelse:\n    exec(hook, {})\nsys.argv = ['connected_enterprise', command, *args]\nraise SystemExit(runner.main())\n'''\n\n\nclass AuditSnapshot302(unittest.TestCase):\n    @classmethod\n    def invoke(cls, cwd, *args, injected=False):\n        command = ([sys.executable, '-c', DRIVER, HOOK, *args] if injected\n                   else [sys.executable, '-m', 'connected_enterprise', *args])\n        before = resource.getrusage(resource.RUSAGE_CHILDREN)\n        start = time.monotonic()\n        code = None\n        try:\n            p = subprocess.run(command, cwd=cwd,\n                               env={**os.environ, 'PYTHONPATH': str(cwd), 'PYTHONDONTWRITEBYTECODE': '1'},\n                               capture_output=True, text=True)\n            code = p.returncode\n            return p\n        finally:\n            after = resource.getrusage(resource.RUSAGE_CHILDREN)\n            print(json.dumps({'command': args[0], 'injected': injected, 'exit': code,\n                              'wall_seconds': time.monotonic()-start,\n                              'waited_child_cpu_seconds': after.ru_utime+after.ru_stime-before.ru_utime-before.ru_stime}),\n                  file=sys.stderr, flush=True)\n\n    @classmethod\n    def setUpClass(cls):\n        cls.temp = tempfile.TemporaryDirectory(prefix='snapshot302-')\n        cls.addClassCleanup(cls.temp.cleanup)\n        cls.root = Path(cls.temp.name)\n        private = cls.root / 'fixture'\n        archive = cls.root / 'fixture.zip'\n        for args in [('run', '--smoke', '--output', str(private)),\n                     ('package', '--output', str(private), '--archive', str(archive))]:\n            p = cls.invoke(ROOT, *args)\n            if p.returncode:\n                raise AssertionError('FIXTURE_COMMAND_FAILED: ' + args[0] + '; exit ' + str(p.returncode))\n        cls.public = cls.root / 'public'\n        with zipfile.ZipFile(archive) as z:\n            if z.testzip() is not None or any(n.endswith('.adaptive-simulation-key') or '.sqlite' in n for n in z.namelist()):\n                raise AssertionError('TEST_REQUIRES_KEY_FREE_FIXTURE')\n            z.extractall(cls.public)\n        # No further operations on the private test fixture. Test exclusively\n        # against copies of the existing canonical key-free package.\n        p = cls.invoke(cls.public / 'source', 'audit', '--output', str(cls.public))\n        if p.returncode or not json.loads(p.stdout)['accepted']:\n            raise AssertionError('PUBLIC_FIXTURE_AUDIT_FAILED')\n        p = cls.invoke(cls.public / 'source', 'comparison', '--output', str(cls.public))\n        if p.returncode:\n            raise AssertionError('PUBLIC_FIXTURE_COMPARISON_FAILED')\n        cls.baseline = json.loads(p.stdout)\n        if not cls.baseline['audit']['accepted'] or not cls.baseline['pairs']:\n            raise AssertionError('AUDITED_MATCHED_FIXTURE_REQUIRED')\n\n    def copy(self, name):\n        dest = self.root / name\n        shutil.copytree(self.public, dest)\n        return dest\n\n    def reject_mutated_source(self, dest):\n        p = self.invoke(dest / 'source', 'audit', '--output', str(dest))\n        self.assertNotEqual(p.returncode, 0)\n        self.assertIn('WORLD_RESULT_INDEX_BINDING_CHANGED', p.stderr)\n\n    def test_comparison_must_not_consume_unaudited_profit(self):\n        dest = self.copy('comparison')\n        p = self.invoke(dest / 'source', 'comparison', '--output', str(dest), injected=True)\n        self.assertIn('TEST_PUBLIC_COPY_MUTATION_AFTER_ACCEPTED_AUDIT', p.stderr)\n        self.reject_mutated_source(dest)\n        # Reject or use the already verified snapshot; never accept a mixed one.\n        if p.returncode == 0:\n            got = json.loads(p.stdout)\n            self.assertTrue(got['audit']['accepted'])\n            self.assertEqual(got['pairs'], self.baseline['pairs'], 'Comparison consumed unaudited result data')\n\n    def test_package_must_not_publish_unauditable_snapshot(self):\n        dest = self.copy('package')\n        archive = self.root / 'adversarial.zip'\n        p = self.invoke(dest / 'source', 'package', '--output', str(dest), '--archive', str(archive), injected=True)\n        self.assertIn('TEST_PUBLIC_COPY_MUTATION_AFTER_ACCEPTED_AUDIT', p.stderr)\n        self.reject_mutated_source(dest)\n        if p.returncode:\n            self.assertFalse(archive.exists(), 'Rejected package left a public archive')\n        else:\n            extracted = self.root / 'adversarial-extracted'\n            with zipfile.ZipFile(archive) as z:\n                self.assertIsNone(z.testzip())\n                z.extractall(extracted)\n            check = self.invoke(extracted / 'source', 'audit', '--output', str(extracted))\n            self.assertEqual(check.returncode, 0, 'Package returned success for an unauditable snapshot')\n            self.assertTrue(json.loads(check.stdout)['accepted'])\n\n\nif __name__ == '__main__':\n    unittest.main()\n"

def blob(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

# Additional controls do not edit the frozen regression assertions.
CONTROLS = r'''
import sys, unittest
sys.path.insert(0, "tests")
from test_connected_audit_snapshot302 import AuditSnapshot302
def existing_destination(self):
    dest = self.copy("collision")
    archive = self.root / "existing.zip"
    archive.write_bytes(b"existing destination must survive")
    p = self.invoke(dest / "source", "package", "--output", str(dest), "--archive", str(archive))
    self.assertNotEqual(p.returncode, 0)
    self.assertEqual(archive.read_bytes(), b"existing destination must survive")
def staged_link_race(self):
    dest = self.copy("race")
    archive = self.root / "race.zip"
    # Inject only a synthetic competitor at publication, after staged audit.
    script = """
import os, sys
from pathlib import Path
from connected_enterprise import runner
real_link = os.link
def race(source, destination, *a, **kw):
    if Path(destination) == Path(sys.argv[1]):
        with open(destination, "xb") as f:
            f.write(b"competing destination")
    return real_link(source, destination, *a, **kw)
runner.os.link = race
runner.package(sys.argv[2], sys.argv[1])
"""
    import subprocess, os, resource, time, json
    start = time.monotonic()
    before = resource.getrusage(resource.RUSAGE_CHILDREN)
    p = None
    try:
        p = subprocess.run([sys.executable, "-c", script, str(archive), str(dest)],
                           cwd=dest / "source", capture_output=True, text=True,
                           env={**os.environ, "PYTHONPATH": str(dest / "source"),
                                "PYTHONDONTWRITEBYTECODE": "1"})
    finally:
        after = resource.getrusage(resource.RUSAGE_CHILDREN)
        print(json.dumps({"command":"publication_race", "exit":None if p is None else p.returncode,
                          "wall_seconds":time.monotonic()-start,
                          "waited_child_cpu_seconds":after.ru_utime+after.ru_stime-before.ru_utime-before.ru_stime}),
              file=sys.stderr, flush=True)
    self.assertNotEqual(p.returncode, 0)
    self.assertEqual(archive.read_bytes(), b"competing destination")
    self.assertIn("FileExistsError", p.stderr)
    self.assertFalse(list(archive.parent.glob(".connected-package-*")))
# 305 prospective acceptance: one registered 49-day exposed engineering
# reproduction (immutable input blob below), both worlds, exactly four events
# before resume, one completed resume, one public package and independent audit.
# No retries, changes to input, financial verifier, account authority or 302 tests.
# 304 completed at f8b147e4 with four tests, job 141617273779; do not relabel it.
def resumed_package(self):
    import hashlib, json, zipfile
    from pathlib import Path
    source = Path.cwd()
    config = source / "campaign/overnight-022/OPERATOR_INPUT.json"
    raw = config.read_bytes()
    self.assertEqual(hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest(),
                     "96e36e2f27c0366b086b44e176843aef63688cd2")
    private = self.root / "registered305"
    archive = self.root / "registered305-public.zip"
    public = self.root / "registered305-extracted"
    def command(cwd, *args):
        receipt = self.invoke(cwd, *args)
        self.assertEqual(receipt.returncode, 0, "305 CLI command failed: " + args[0])
        return json.loads(receipt.stdout)
    def worlds(directory):
        return {p.parent.name: json.loads(p.read_text())
                for p in (directory / "worlds").glob("*/RESULT.json")}
    def native(row):
        return row["owned_account"]["ledger"]["actions"], row["summary"]
    registration = command(source, "register", "--config", str(config), "--output", str(private))
    self.assertFalse(registration["accounts_created"])
    self.assertEqual(len(registration["tasks"]), 2)
    self.assertFalse(list(private.rglob("*.sqlite*")))
    frozen = private / "source"
    paused = command(frozen, "operate", "--output", str(private), "--max-events", "4")
    self.assertFalse(paused["complete"])
    self.assertFalse((private / "COMPLETE.json").exists())
    partial = worlds(private)
    self.assertEqual(len(partial), 2)
    for row in partial.values():
        self.assertFalse(row["complete"])
        self.assertEqual(row["processed_events"], 4)
        self.assertTrue(native(row)[0])
    command(frozen, "resume", "--output", str(private))
    final = worlds(private)
    self.assertEqual(set(final), set(partial))
    for name, row in final.items():
        self.assertTrue(row["complete"])
        self.assertGreater(row["processed_events"], 4)
        actions, _ = native(partial[name])
        self.assertEqual(native(row)[0][:len(actions)], actions)
        self.assertEqual(row["source"], partial[name]["source"])
        self.assertEqual(row["config"], partial[name]["config"])
    command(frozen, "resume", "--output", str(private))
    self.assertEqual({n: native(v) for n, v in worlds(private).items()},
                     {n: native(v) for n, v in final.items()})
    audit = command(frozen, "audit", "--output", str(private))
    self.assertTrue(audit["accepted"])
    comparison = command(frozen, "comparison", "--output", str(private))
    self.assertFalse(comparison["funding_authority"])
    self.assertEqual(len(comparison["pairs"]), 1)
    packed = command(frozen, "package", "--output", str(private), "--archive", str(archive))
    h = hashlib.sha256()
    with archive.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    self.assertEqual(packed["sha256"], h.hexdigest())
    self.assertEqual(packed["bytes"], archive.stat().st_size)
    with zipfile.ZipFile(archive) as z:
        self.assertIsNone(z.testzip())
        self.assertFalse(any(n.endswith(".adaptive-simulation-key") or ".sqlite" in n for n in z.namelist()))
        z.extractall(public)
    independent = command(public / "source", "audit", "--output", str(public))
    self.assertEqual(independent, audit)
    self.assertEqual(worlds(public), worlds(private))
    independent_comparison = command(public / "source", "comparison", "--output", str(public))
    self.assertEqual(independent_comparison, comparison)
    print(json.dumps({"stage":"registered305", "worlds":len(final),
                      "source_sha256":registration["source_sha256"],
                      "frozen_sha256":registration["frozen_sha256"],
                      "archive_sha256":packed["sha256"],
                      "archive_bytes":packed["bytes"],
                      "partial_events":4,
                      "final_events":[final[n]["processed_events"] for n in sorted(final)],
                      "public_audit_accepted":True,
                      "actual_billing":None}), flush=True)
# 309 prospective privacy control. Only an authored non-secret marker is
# used, in a disposable already key-free copy; never read a simulation key.
# Keep the 303 baseline behavior explicit, then qualify a narrow refusal.
def public_linked_marker(self):
    import hashlib, json, os, resource, subprocess, sys, time, zipfile
    from pathlib import Path
    dest = self.copy("linked-marker309")
    excluded = dest / "synthetic-excluded-marker.sqlite"
    alias = dest / "synthetic-public-alias.txt"
    marker = b"AUTHORED_NONSECRET_MARKER_309"
    excluded.write_bytes(marker)
    os.link(excluded, alias)
    self.assertEqual(alias.stat().st_nlink, 2)
    old_archive = self.root / "old303-marker.zip"
    new_archive = self.root / "new309-marker.zip"
    ordinary_archive = self.root / "ordinary309-marker.zip"
    # Exercise the precise prior 303 packaging function by undoing only
    # the newly registered one-line guard in a child process. The actual
    # frozen audit, source binding and finance are unchanged.
    script = """
import inspect, sys
from connected_enterprise import runner
source = inspect.getsource(runner.package)
guard = "                if p.stat().st_nlink != 1:raise ValueError('PUBLIC_PACKAGE_LINKED_FILE_REFUSED')\\n"
assert source.count(guard) == 1
exec(compile(source.replace(guard, '', 1), 'prior303-package', 'exec'), runner.__dict__)
runner.package(sys.argv[1], sys.argv[2])
"""
    before = resource.getrusage(resource.RUSAGE_CHILDREN)
    start = time.monotonic()
    old = None
    try:
        old = subprocess.run([sys.executable, "-B", "-c", script, str(dest), str(old_archive)],
                             cwd=dest / "source", capture_output=True, text=True,
                             env={**os.environ, "PYTHONPATH":str(dest / "source"),
                                  "PYTHONDONTWRITEBYTECODE":"1"})
    finally:
        after = resource.getrusage(resource.RUSAGE_CHILDREN)
        print(json.dumps({"command":"prior303_linked_marker", "exit":None if old is None else old.returncode,
                          "wall_seconds":time.monotonic()-start,
                          "waited_child_cpu_seconds":after.ru_utime+after.ru_stime-before.ru_utime-before.ru_stime}),
              file=sys.stderr, flush=True)
    self.assertEqual(old.returncode, 0, "Prior 303 behavior must be observed, not assumed")
    with zipfile.ZipFile(old_archive) as z:
        self.assertIsNone(z.testzip())
        self.assertNotIn(excluded.name, z.namelist())
        self.assertEqual(z.read(alias.name), marker)
    print(json.dumps({"stage":"linked-marker309-prior303", "privacy_verdict":"FAIL",
                      "synthetic_marker_in_archive":True, "actual_private_material_used":False,
                      "scope":"function-level prior303 packaging on audited frozen candidate fixture"}), flush=True)
    old_archive.unlink()
    repaired = self.invoke(dest / "source", "package", "--output", str(dest),
                           "--archive", str(new_archive))
    self.assertNotEqual(repaired.returncode, 0)
    self.assertIn("PUBLIC_PACKAGE_LINKED_FILE_REFUSED", repaired.stderr)
    self.assertFalse(new_archive.exists())
    self.assertFalse(list(new_archive.parent.glob(".connected-package-*")))
    alias.unlink()
    ordinary = self.invoke(dest / "source", "package", "--output", str(dest),
                           "--archive", str(ordinary_archive))
    self.assertEqual(ordinary.returncode, 0)
    with zipfile.ZipFile(ordinary_archive) as z:
        self.assertIsNone(z.testzip())
        self.assertNotIn(excluded.name, z.namelist())
        self.assertNotIn(alias.name, z.namelist())
    print(json.dumps({"stage":"linked-marker309-candidate", "privacy_verdict":"PASS",
                      "scope":"stable hardlink alias only; not a general confidentiality or race proof",
                      "actual_private_material_used":False,
                      "actual_billing":None}), flush=True)

# 311: publication must refuse a stable symlink destination or parent, even
# when its resolved target does not exist. All paths/markers are test-owned.
# Keep the prior six cases and their original acceptance criteria intact.
def archive_symlink_refused(self):
    import subprocess, sys, os, resource, time, json, zipfile
    from pathlib import Path
    dest = self.copy("archive-symlink311")
    target = self.root / "unintended311.zip"
    alias = self.root / "alias311.zip"
    alias.symlink_to(target)
    # Reproduce the prior candidate, removing only the new path precheck.
    script = """
import inspect, sys
from connected_enterprise import runner
source = inspect.getsource(runner.package)
guard = "    raw_archive=Path(archive).absolute()\\n    if any(q.is_symlink() for q in [raw_archive,*raw_archive.parents]):raise ValueError('PUBLIC_ARCHIVE_SYMLINK_REFUSED')\\n"
assert source.count(guard) == 1
exec(compile(source.replace(guard, '', 1), 'prior310-package', 'exec'), runner.__dict__)
runner.package(sys.argv[1], sys.argv[2])
"""
    before = resource.getrusage(resource.RUSAGE_CHILDREN)
    start = time.monotonic()
    p = None
    try:
        p = subprocess.run([sys.executable, "-B", "-c", script, str(dest), str(alias)],
                           cwd=dest / "source", capture_output=True, text=True,
                           env={**os.environ, "PYTHONPATH":str(dest / "source"),
                                "PYTHONDONTWRITEBYTECODE":"1"})
    finally:
        after = resource.getrusage(resource.RUSAGE_CHILDREN)
        print(json.dumps({"command":"prior310_archive_symlink", "exit":None if p is None else p.returncode,
                          "wall_seconds":time.monotonic()-start,
                          "waited_child_cpu_seconds":after.ru_utime+after.ru_stime-before.ru_utime-before.ru_stime}),
              file=sys.stderr, flush=True)
    self.assertEqual(p.returncode, 0, "Prior behavior must actually be reproduced")
    self.assertTrue(alias.is_symlink())
    self.assertTrue(target.is_file())
    with zipfile.ZipFile(target) as z:
        self.assertIsNone(z.testzip())
    target.unlink()
    print(json.dumps({"stage":"archive-symlink311-prior310","destination_integrity":"FAIL",
                      "synthetic_fixture_only":True}), flush=True)
    rejected = self.invoke(dest / "source", "package", "--output", str(dest), "--archive", str(alias))
    self.assertNotEqual(rejected.returncode, 0)
    self.assertIn("PUBLIC_ARCHIVE_SYMLINK_REFUSED", rejected.stderr)
    self.assertTrue(alias.is_symlink())
    self.assertFalse(target.exists())
    actual_parent = self.root / "actual-parent311"
    actual_parent.mkdir()
    parent_alias = self.root / "parent-alias311"
    parent_alias.symlink_to(actual_parent, target_is_directory=True)
    rejected = self.invoke(dest / "source", "package", "--output", str(dest),
                           "--archive", str(parent_alias / "unexpected.zip"))
    self.assertNotEqual(rejected.returncode, 0)
    self.assertIn("PUBLIC_ARCHIVE_SYMLINK_REFUSED", rejected.stderr)
    self.assertEqual(list(actual_parent.iterdir()), [])
    self.assertFalse(list(self.root.glob(".connected-package-*")))
    print(json.dumps({"stage":"archive-symlink311-candidate","destination_integrity":"PASS",
                      "scope":"stable symbolic links only; concurrent directory replacement not qualified",
                      "actual_billing":None}), flush=True)
AuditSnapshot302.test_archive_symlink_refused = archive_symlink_refused

AuditSnapshot302.test_public_linked_marker_refused = public_linked_marker
AuditSnapshot302.test_existing_destination_preserved = existing_destination
AuditSnapshot302.test_atomic_publication_collision = staged_link_race
AuditSnapshot302.test_registered_resume_then_independent_public_audit = resumed_package
unittest.main(module="test_connected_audit_snapshot302", verbosity=2)
'''

class AuditSnapshot304(unittest.TestCase):
    def test_owner_isolated_candidate(self):
        from connected_enterprise.runner import source_paths
        original = (ROOT / "connected_enterprise/runner.py").read_bytes()
        self.assertEqual(blob(original), ORIGINAL_RUNNER_BLOB)
        self.assertEqual(blob(PATCH.encode()), PATCH_BLOB)
        self.assertEqual(blob(REGRESSION.encode()), REGRESSION_BLOB)
        # The frozen 303 diff is one contiguous hunk. Require exact unique old
        # bytes; no fuzzy patching, no edits to verifier or financial source.
        lines = PATCH.splitlines(keepends=True)
        self.assertEqual(sum(line.startswith("@@ ") for line in lines), 1)
        hunk = lines[4:]
        self.assertTrue(all(line.startswith(("+", "-", " ")) for line in hunk))
        old = "".join(line[1:] for line in hunk if line[0] in "- ").encode()
        new = "".join(line[1:] for line in hunk if line[0] in "+ ").encode()
        self.assertEqual(original.count(old), 1)
        corrected = original.replace(old, new, 1)
        # Additive 309 refinement, separate from frozen 303 patch bytes.
        # This is a narrow stable-hardlink refusal, not a generic privacy proof.
        anchor = b"                if '.sqlite' in p.name:continue\n                z.write(p,p.relative_to(output).as_posix())"
        self.assertEqual(corrected.count(anchor), 1)
        corrected = corrected.replace(anchor, anchor.replace(
            b"                z.write", b"                if p.stat().st_nlink != 1:raise ValueError('PUBLIC_PACKAGE_LINKED_FILE_REFUSED')\n                z.write"), 1)
        # 311 additive stable destination-path check; do not change frozen PATCH.
        package_anchor = b"    import tempfile\n    output=Path(output).resolve();archive=Path(archive).resolve()\n"
        package_guard = b"    raw_archive=Path(archive).absolute()\n    if any(q.is_symlink() for q in [raw_archive,*raw_archive.parents]):raise ValueError('PUBLIC_ARCHIVE_SYMLINK_REFUSED')\n"
        self.assertEqual(corrected.count(package_anchor), 1)
        corrected = corrected.replace(package_anchor, b"    import tempfile\n" + package_guard + package_anchor.split(b"\n", 1)[1], 1)
        compile(corrected, "connected_enterprise/runner.py", "exec")
        start = time.monotonic()
        children = resource.getrusage(resource.RUSAGE_CHILDREN)
        self_before = time.process_time()
        p = None
        inventory = {}
        try:
            with tempfile.TemporaryDirectory(prefix="candidate304-") as directory:
                candidate = Path(directory) / "source"
                own = Path(__file__).relative_to(ROOT).as_posix()
                for name in source_paths(ROOT):
                    if name == own:
                        continue
                    src = ROOT / name
                    self.assertFalse(src.is_symlink())
                    dst = candidate / name
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(src, dst)
                    inventory[name] = hashlib.sha256(dst.read_bytes()).hexdigest()
                (candidate / "connected_enterprise/runner.py").write_bytes(corrected)
                (candidate / "tests/test_connected_audit_snapshot302.py").write_text(REGRESSION, encoding="utf-8")
                inventory["connected_enterprise/runner.py"] = hashlib.sha256(corrected).hexdigest()
                inventory["tests/test_connected_audit_snapshot302.py"] = hashlib.sha256(REGRESSION.encode()).hexdigest()
                observed = {name.relative_to(candidate).as_posix(): hashlib.sha256(name.read_bytes()).hexdigest()
                            for name in candidate.rglob("*") if name.is_file()}
                self.assertEqual(observed, inventory)
                print(json.dumps({"candidate_file_count":len(inventory),
                                  "candidate_bytes":sum(p.stat().st_size for p in candidate.rglob("*") if p.is_file()),
                                  "candidate_runner_sha256":inventory["connected_enterprise/runner.py"],
                                  "candidate_inventory_sha256":hashlib.sha256(json.dumps(inventory,sort_keys=True).encode()).hexdigest(),
                                  "original_regression_git_blob":REGRESSION_BLOB}), flush=True)
                # Fresh child imports only the candidate source; the original
                # regression fixture performs real run/package/audit/comparison.
                p = subprocess.run([sys.executable, "-B", "-c", CONTROLS],
                                   cwd=candidate, env={**os.environ, "PYTHONPATH":str(candidate),
                                                        "PYTHONDONTWRITEBYTECODE":"1"})
                self.assertEqual(p.returncode, 0)
        finally:
            after = resource.getrusage(resource.RUSAGE_CHILDREN)
            print(json.dumps({"stage":"candidate304", "exit":None if p is None else p.returncode,
                              "wall_seconds":time.monotonic()-start,
                              "self_cpu_seconds":time.process_time()-self_before,
                              "waited_child_cpu_seconds":after.ru_utime+after.ru_stime-children.ru_utime-children.ru_stime,
                              "actual_billing":None}), flush=True)
        self.assertEqual((ROOT / "connected_enterprise/runner.py").read_bytes(), original)
