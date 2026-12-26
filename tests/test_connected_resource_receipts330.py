"""Standalone stdlib regression of the existing local measurement command."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(os.environ.get('AGI_RESOURCE_RECEIPT_TEST_SCRIPT', Path(__file__).resolve().parents[1]/'scripts/measure_overnight022.py')).resolve()

class ResourceReceiptTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.receipt = Path(self.temp.name)/'run.json'

    def invoke(self, *command):
        return subprocess.run([sys.executable, str(SCRIPT), '--receipt', str(self.receipt), '--', *command], capture_output=True)

    def snapshot(self):
        return {p.name:p.read_bytes() for p in self.receipt.parent.iterdir()}

    def test_completed_success(self):
        r = self.invoke(sys.executable, '-c', 'print("completed")')
        self.assertEqual(r.returncode, 0)
        data = json.loads(self.receipt.read_text())
        self.assertEqual(data['exit_code'], 0)
        self.assertGreaterEqual(data['total_measured_command_cpu_seconds'], 0)
        self.assertEqual(self.receipt.with_suffix('.stdout').read_text(), 'completed\n')
        snapshot = self.snapshot()
        self.assertNotEqual(self.invoke(sys.executable, '-c', 'print("second")').returncode, 0)
        self.assertEqual(snapshot, self.snapshot())

    def test_failed_child_receipt(self):
        r = self.invoke(sys.executable, '-c', 'import sys; print("failure", file=sys.stderr); sys.exit(7)')
        self.assertEqual(r.returncode, 7)
        self.assertEqual(json.loads(self.receipt.read_text())['exit_code'], 7)
        self.assertEqual(self.receipt.with_suffix('.stderr').read_text(), 'failure\n')

    def test_incomplete_launch_evidence(self):
        r = self.invoke(str(self.receipt.parent/'not-a-command'))
        self.assertNotEqual(r.returncode, 0)
        self.assertFalse(self.receipt.exists())
        self.assertTrue(self.receipt.with_suffix('.started.json').exists())
        snapshot = self.snapshot()
        self.assertNotEqual(self.invoke(sys.executable, '-c', 'print("retry")').returncode, 0)
        self.assertEqual(snapshot, self.snapshot())

    def test_orphan_stdout_evidence(self):
        self.receipt.with_suffix('.stdout').write_text('prior output\n')
        snapshot = self.snapshot()
        self.assertNotEqual(self.invoke(sys.executable, '-c', 'print("retry")').returncode, 0)
        self.assertEqual(snapshot, self.snapshot())

    def test_orphan_stderr_evidence(self):
        self.receipt.with_suffix('.stderr').write_text('prior error\n')
        snapshot = self.snapshot()
        self.assertNotEqual(self.invoke(sys.executable, '-c', 'print("retry")').returncode, 0)
        self.assertEqual(snapshot, self.snapshot())

    def test_two_cooperative_writers(self):
        argv = [sys.executable, str(SCRIPT), '--receipt', str(self.receipt), '--', sys.executable, '-c', 'import time; time.sleep(.2); print("completed")']
        a = subprocess.Popen(argv, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        b = subprocess.Popen(argv, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        a.communicate(timeout=10); b.communicate(timeout=10)
        self.assertEqual(sum(p.returncode == 0 for p in (a,b)), 1)
        self.assertEqual(json.loads(self.receipt.read_text())['exit_code'], 0)
        self.assertEqual(self.receipt.with_suffix('.stdout').read_text(), 'completed\n')

if __name__ == '__main__':
    unittest.main()
