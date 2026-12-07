# SPDX-License-Identifier: Apache-2.0
"""Exercise both historical CLI forms and the release-bound five-application TEST route."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from shutil import copyfile, copytree
import subprocess
import sys

from cryptogenesis import wallet
from qualification.frontier_capture_campaign import campaign_history
from sovereign_compute import frontier_capture

RC12 = '86b5dbd2a4f0d455a1c33411423fd4a91e31b2aa'
RC13 = '8aa36391db8cadd0fc80e74527261f6de66e31f9'
PRODUCT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ('alpha', 'jobs', 'fleet', 'manager', 'output'):
        parser.add_argument('--' + name, required=True, type=Path)
    parser.add_argument('--historical-python', type=Path, required=True, help='Python with the original RC.12 distribution')
    args = parser.parse_args()
    args.output = args.output.resolve()
    args.output.mkdir(mode=0o700, parents=True, exist_ok=False)
    command = [sys.executable, '-B', str(PRODUCT / 'scripts/qualify_sovereign_ecosystem.py')]
    for name in ('alpha', 'jobs', 'fleet', 'manager'):
        command.extend(['--' + name, str(getattr(args, name).resolve(strict=True))])
    for name, selection in [('missing-source', ['--foundation-release', 'rc13']),
                            ('wrong-source', ['--foundation-release', 'rc13', '--trusted-source', RC12]),
                            ('wrong-historical-source', ['--foundation-release', 'rc12', '--trusted-source', RC13])]:
        out = args.output / name
        response = subprocess.run([*command, *selection, '--output', str(out)], cwd=PRODUCT, capture_output=True)
        if response.returncode == 0 or b'trusted source' not in response.stderr or out.exists():
            raise ValueError(f'{name} failed to reject the source selection before producing output')
    historical = [str(args.historical_python.absolute()), *command[1:]]
    mixed = args.output / 'rc13-on-old-wallet'
    attempt = subprocess.run([*historical, '--foundation-release', 'rc13', '--trusted-source', RC13,
                              '--output', str(mixed)], cwd=PRODUCT, capture_output=True)
    if attempt.returncode == 0 or b'installed wallet payload differs' not in attempt.stderr or mixed.exists():
        raise ValueError('RC.13 did not reject the original RC.12 wallet before producing output')
    legacy = None
    for name, selection in [('default', []), ('explicit-rc12', ['--foundation-release', 'rc12', '--trusted-source', RC12]),
                            ('rc13', ['--foundation-release', 'rc13', '--trusted-source', RC13])]:
        out = args.output / name
        runtime = historical if name == 'explicit-rc12' else command
        if name == 'rc13':
            runtime = [command[0], '-I', *command[1:]]
        result = subprocess.run([*runtime, *selection, '--output', str(out)], cwd=PRODUCT, stdout=subprocess.PIPE, check=True)
        report = json.loads(result.stdout)
        if report != wallet.read_json(out / 'replay-report.json') or report['head']['height'] != 22:
            raise ValueError(f'{name} produced an inconsistent report or incomplete history')
        if name != 'rc13':
            if report['rc12_source'] != RC12 or 'RC.12' not in report['scope'] or 'foundation' in report:
                raise ValueError('Historical source or report format changed')
            if legacy is not None and (report.keys() != legacy.keys() or report['successors'][0].keys() != legacy['successors'][0].keys()):
                raise ValueError('Historical CLI forms produced different report fields')
            legacy = report
    head_file = args.output / 'selected-head.json'
    wallet.write_json(head_file, report['head'])
    verify_command = [sys.executable, '-B', str(PRODUCT / 'scripts/verify_sovereign_ecosystem.py'), str(out),
                      '--head', str(head_file), '--trusted-source', RC13, '--manager', str(args.manager.resolve(strict=True))]
    accepted = subprocess.run(verify_command, cwd=PRODUCT, stdout=subprocess.PIPE, check=True)
    (args.output / 'verified.json').write_bytes(accepted.stdout)

    certificate = wallet.read_json(out / 'harness-certificate.json')
    history = campaign_history(out / 'history', report['head'])
    try:
        try:
            frontier_capture.verify(history, report['head'], RC12, certificate)
        except ValueError as error:
            if 'independently selected chain or source' not in str(error):
                raise
        else:
            raise ValueError('RC.12 unexpectedly verified the RC.13 origin certificate')
    finally:
        history.close()

    # Keep the authentic file intact. A tampered copy must fail under the public verifier.
    modified = args.output / 'changed-successor'
    modified.mkdir()
    copytree(out / 'history', modified / 'history')
    copyfile(out / 'harness-certificate.json', modified / 'harness-certificate.json')
    report['successors'][1]['agreement']['source'] = RC12
    wallet.write_json(modified / 'replay-report.json', report)
    verify_command[3] = str(modified)
    invalid = subprocess.run(verify_command, cwd=PRODUCT, capture_output=True)
    if invalid.returncode == 0 or b'Successor agreement differs' not in invalid.stderr:
        raise ValueError('Verifier failed to detect a substituted successor agreement')
    controls = {'historical_profiles': ['default', 'explicit-rc12'], 'rc13_certificate_rejects_rc12': True,
                'rc13_rejects_mixed_successor': True, 'rc13_rejects_historical_wallet': True,
                'selected_checkpoint': report['head'],
                'verified_receipt_sha256': sha256(accepted.stdout).hexdigest()}
    (args.output / 'controls.json').write_text(json.dumps(controls, indent=2) + '\n')


if __name__ == '__main__':
    main()
