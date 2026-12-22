"""Canonical CLI audit-to-use regression; test-owned fixture, never owner custody.

Both adversarial tests assert the safety invariant, not the historical failure.
An unchanged release is expected to fail until the integration owner repairs it.
"""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile
import resource
import time

ROOT = Path(__file__).resolve().parents[1]
DELTA = 123456789
# Executed only in a disposable public-copy test. No source changes, no signer,
# no mocked audit/scale/ledger. Interpose immediately after audit receipt write.
HOOK = r'''
from pathlib import Path
import json
from connected_enterprise import runner
original_write = runner.write
def after_receipt(path, value):
    original_write(path, value)
    p = Path(path)
    if p.name != 'PACKAGE_AUDIT.json' or not value.get('accepted'):
        return
    for q in sorted((p.parent / 'worlds').glob('*/RESULT.json')):
        row = json.loads(q.read_text())
        if row['arm'] == 'growth':
            row['owned_account']['ledger']['summary']['profit'] += 123456789
            q.write_text(json.dumps(row))
            print('TEST_PUBLIC_COPY_MUTATION_AFTER_ACCEPTED_AUDIT', file=__import__('sys').stderr)
            return
    raise AssertionError('TEST_GROWTH_ARM_REQUIRED')
runner.write = after_receipt
'''
# Comparison uses the actual frozen-source child. Inject the hook into that
# child, leaving dispatch, source verification, native audit and compare intact.
DRIVER = r'''
import subprocess, sys
from connected_enterprise import runner
hook = sys.argv[1]
command = sys.argv[2]
args = sys.argv[3:]
if command == 'comparison':
    original_call = subprocess.call
    def child(argv, *a, **kw):
        assert argv[1] == '-c' and 'runner import comparison' in argv[2]
        return original_call([*argv[:2], hook + '\n' + argv[2], *argv[3:]], *a, **kw)
    runner.subprocess.call = child
else:
    exec(hook, {})
sys.argv = ['connected_enterprise', command, *args]
raise SystemExit(runner.main())
'''


class AuditSnapshot302(unittest.TestCase):
    @classmethod
    def invoke(cls, cwd, *args, injected=False):
        command = ([sys.executable, '-c', DRIVER, HOOK, *args] if injected
                   else [sys.executable, '-m', 'connected_enterprise', *args])
        before = resource.getrusage(resource.RUSAGE_CHILDREN)
        start = time.monotonic()
        code = None
        try:
            p = subprocess.run(command, cwd=cwd,
                               env={**os.environ, 'PYTHONPATH': str(cwd), 'PYTHONDONTWRITEBYTECODE': '1'},
                               capture_output=True, text=True)
            code = p.returncode
            return p
        finally:
            after = resource.getrusage(resource.RUSAGE_CHILDREN)
            print(json.dumps({'command': args[0], 'injected': injected, 'exit': code,
                              'wall_seconds': time.monotonic()-start,
                              'waited_child_cpu_seconds': after.ru_utime+after.ru_stime-before.ru_utime-before.ru_stime}),
                  file=sys.stderr, flush=True)

    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory(prefix='snapshot302-')
        cls.addClassCleanup(cls.temp.cleanup)
        cls.root = Path(cls.temp.name)
        private = cls.root / 'fixture'
        archive = cls.root / 'fixture.zip'
        for args in [('run', '--smoke', '--output', str(private)),
                     ('package', '--output', str(private), '--archive', str(archive))]:
            p = cls.invoke(ROOT, *args)
            if p.returncode:
                raise AssertionError('FIXTURE_COMMAND_FAILED: ' + args[0] + '; exit ' + str(p.returncode))
        cls.public = cls.root / 'public'
        with zipfile.ZipFile(archive) as z:
            if z.testzip() is not None or any(n.endswith('.adaptive-simulation-key') or '.sqlite' in n for n in z.namelist()):
                raise AssertionError('TEST_REQUIRES_KEY_FREE_FIXTURE')
            z.extractall(cls.public)
        # No further operations on the private test fixture. Test exclusively
        # against copies of the existing canonical key-free package.
        p = cls.invoke(cls.public / 'source', 'audit', '--output', str(cls.public))
        if p.returncode or not json.loads(p.stdout)['accepted']:
            raise AssertionError('PUBLIC_FIXTURE_AUDIT_FAILED')
        p = cls.invoke(cls.public / 'source', 'comparison', '--output', str(cls.public))
        if p.returncode:
            raise AssertionError('PUBLIC_FIXTURE_COMPARISON_FAILED')
        cls.baseline = json.loads(p.stdout)
        if not cls.baseline['audit']['accepted'] or not cls.baseline['pairs']:
            raise AssertionError('AUDITED_MATCHED_FIXTURE_REQUIRED')

    def copy(self, name):
        dest = self.root / name
        shutil.copytree(self.public, dest)
        return dest

    def reject_mutated_source(self, dest):
        p = self.invoke(dest / 'source', 'audit', '--output', str(dest))
        self.assertNotEqual(p.returncode, 0)
        self.assertIn('WORLD_RESULT_INDEX_BINDING_CHANGED', p.stderr)

    def test_comparison_must_not_consume_unaudited_profit(self):
        dest = self.copy('comparison')
        p = self.invoke(dest / 'source', 'comparison', '--output', str(dest), injected=True)
        self.assertIn('TEST_PUBLIC_COPY_MUTATION_AFTER_ACCEPTED_AUDIT', p.stderr)
        self.reject_mutated_source(dest)
        # Reject or use the already verified snapshot; never accept a mixed one.
        if p.returncode == 0:
            got = json.loads(p.stdout)
            self.assertTrue(got['audit']['accepted'])
            self.assertEqual(got['pairs'], self.baseline['pairs'], 'Comparison consumed unaudited result data')

    def test_package_must_not_publish_unauditable_snapshot(self):
        dest = self.copy('package')
        archive = self.root / 'adversarial.zip'
        p = self.invoke(dest / 'source', 'package', '--output', str(dest), '--archive', str(archive), injected=True)
        self.assertIn('TEST_PUBLIC_COPY_MUTATION_AFTER_ACCEPTED_AUDIT', p.stderr)
        self.reject_mutated_source(dest)
        if p.returncode:
            self.assertFalse(archive.exists(), 'Rejected package left a public archive')
        else:
            extracted = self.root / 'adversarial-extracted'
            with zipfile.ZipFile(archive) as z:
                self.assertIsNone(z.testzip())
                z.extractall(extracted)
            check = self.invoke(extracted / 'source', 'audit', '--output', str(extracted))
            self.assertEqual(check.returncode, 0, 'Package returned success for an unauditable snapshot')
            self.assertTrue(json.loads(check.stdout)['accepted'])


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
start_marker = "                # Acquire the exact checked object, not a second pathname open.\\n"
end_marker = "        with zipfile.ZipFile(candidate) as z:\\n"
assert source.count(start_marker) == 1 and source.count(end_marker) == 1
start = source.index(start_marker)
end = source.index(end_marker, start)
assert start < end
historical = source[:start] + "                z.write(p,p.relative_to(output).as_posix())\\n" + source[end:]
exec(compile(historical, 'prior303-package', 'exec'), runner.__dict__)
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


# 325: carry the independently qualified descriptor-acquisition cases into
# native regression discovery. Only authored markers on key-free copies.
ACQUISITION_DRIVER = r'''
import os, sys, zipfile
from pathlib import Path
sys.path.insert(0,sys.argv[1])
from connected_enterprise import runner
root, archive, kind = Path(sys.argv[2]),Path(sys.argv[3]),sys.argv[4]
marker=root/'authored-public-marker.txt'
excluded=root/'authored-excluded-marker.sqlite'
swapped=False
def replace(path):
    global swapped
    if not swapped and Path(path)==marker:
        swapped=True
        marker.unlink()
        if kind=='symlink':
            marker.symlink_to(excluded)
        else:
            os.link(excluded,marker)
        print('AUTHORED_MARKER_REPLACED',file=sys.stderr,flush=True)
original_write=zipfile.ZipFile.write
def write(self,filename,*args,**kwargs):
    replace(filename)
    return original_write(self,filename,*args,**kwargs)
original_open=os.open
def acquire(path,*args,**kwargs):
    if not isinstance(path,int):
        replace(path)
    return original_open(path,*args,**kwargs)
zipfile.ZipFile.write=write
os.open=acquire
try:
    result=runner.package(root,archive)
    print(__import__('json').dumps(result))
finally:
    if not swapped: raise AssertionError('REGISTERED_ACQUISITION_SEAM_NOT_EXERCISED')
'''

def descriptor_acquisition(self, kind):
    dest = self.copy("descriptor325-" + kind)
    marker = dest / "authored-public-marker.txt"
    excluded = dest / "authored-excluded-marker.sqlite"
    marker.write_bytes(b"AUTHORED_PUBLIC_NONSECRET")
    excluded.write_bytes(b"AUTHORED_EXCLUDED_NONSECRET")
    archive = self.root / ("descriptor325-" + kind + ".zip")
    before = resource.getrusage(resource.RUSAGE_CHILDREN)
    start = time.monotonic()
    result = None
    try:
        result = subprocess.run(
            [sys.executable, "-I", "-B", "-c", ACQUISITION_DRIVER,
             str(dest / "source"), str(dest), str(archive), kind],
            cwd=dest / "source", capture_output=True, text=True)
    finally:
        after = resource.getrusage(resource.RUSAGE_CHILDREN)
        print(json.dumps({"command": "descriptor325-" + kind,
                          "exit": None if result is None else result.returncode,
                          "wall_seconds": time.monotonic() - start,
                          "waited_child_cpu_seconds": after.ru_utime + after.ru_stime - before.ru_utime - before.ru_stime}),
              file=sys.stderr, flush=True)
    self.assertIn("AUTHORED_MARKER_REPLACED", result.stderr)
    self.assertNotEqual(result.returncode, 0)
    self.assertFalse(archive.exists())
    self.assertFalse(list(self.root.glob(".connected-package-*")))

def descriptor_symlink_refused(self):
    descriptor_acquisition(self, "symlink")

def descriptor_hardlink_refused(self):
    descriptor_acquisition(self, "hardlink")

AuditSnapshot302.test_descriptor_symlink_refused = descriptor_symlink_refused
AuditSnapshot302.test_descriptor_hardlink_refused = descriptor_hardlink_refused

if __name__ == '__main__':
    unittest.main(verbosity=2)
