#!/usr/bin/env python3
"""Emit the exact qualified 319 public-audit correction; never edit owner files.

Source: PR40 ced6c1cb004887dcdafaea59a2976020be649f8e
Qualification: run 49452985533, job 152230821158, workflow blob 7dc43fb3c95abef5cd94899745eb61f66d3b2838
Use: python owner320-capital-audit.py /path/to/owner/connected_enterprise/capital.py > candidate-capital.py
Use a new output path outside the owner tree. This is a source-only proposal,
not an account transition or permission to install. The separate runner patch
owner312-ced6c1cb.patch was also applied in the qualification fixture.
"""
import argparse
import hashlib
import sys
from pathlib import Path

INPUT_SHA256 = "c2fa7d64b6df2ef10797ae09561e1d38ed67a04b0c8fe93c6ac0b34087a47539"
OUTPUT_SHA256 = "2dc873060a0ca31b2cadd9381b236789316d73a62e81ee5021f6dee907e72c4a"
CHANGES = [
    [
        "    if result['state']['queue'] != scheduled['queue'][len(observed_events):] or result['complete'] is not (not result['state']['queue']):\n",
        "    expected_last_hour = observed_events[-1]['hour'] if observed_events else scheduled['last_hour']\n    if type(result['state']['last_hour']) is not int or result['state']['last_hour'] != expected_last_hour:\n        raise ValueError('NATIVE_CAPITAL_LAST_HOUR_NOT_REDERIVED')\n    if result['state']['queue'] != scheduled['queue'][len(observed_events):] or result['complete'] is not (not result['state']['queue']):\n"
    ],
    [
        "    for decision in decisions:\n        opportunity = registration['opportunities'][decision['index']]\n",
        "    arrival_details = {event['id']: event for event in observed_events if event['kind'] == 'arrival'}\n    for decision in decisions:\n        opportunity = registration['opportunities'][decision['index']]\n"
    ],
    [
        "            raise ValueError('NATIVE_CAPITAL_FUNDING_POLICY_NOT_REDERIVED')\n",
        "            raise ValueError('NATIVE_CAPITAL_FUNDING_POLICY_NOT_REDERIVED')\n        expected_reason = ('ADMITTED' if admitted else 'VOLUNTARY_OUTSIDE_CHOICE' if decision['buyer']['choice'] != 'us'\n                           else 'INSUFFICIENT_OR_COMMITTED_CASH' if not affordable else 'RECYCLING_DISABLED_SEED_CAP' if not policy_funded\n                           else 'NONPOSITIVE_COMPLETE_COST_EXPECTATION_OR_STOPPED_ACCOUNT')\n        arrival = arrival_details['arrival-' + opportunity['id']]\n        if decision.get('reason') != expected_reason or arrival.get('decision') != expected_reason or arrival.get('order_id') != opportunity['id']:\n            raise ValueError('NATIVE_CAPITAL_DECISION_REASON_NOT_REDERIVED')\n"
    ]
]

def transform(raw: bytes) -> bytes:
    if hashlib.sha256(raw).hexdigest() != INPUT_SHA256:
        raise ValueError("OWNER_CAPITAL_INPUT_NOT_PINNED")
    data = raw
    for old, new in CHANGES:
        old, new = old.encode("utf-8"), new.encode("utf-8")
        if data.count(old) != 1:
            raise ValueError("OWNER_CAPITAL_REPLACEMENT_NOT_UNIQUE")
        data = data.replace(old, new, 1)
    reverse = data
    for old, new in reversed(CHANGES):
        old, new = old.encode("utf-8"), new.encode("utf-8")
        if reverse.count(new) != 1:
            raise ValueError("OWNER_CAPITAL_REVERSE_NOT_UNIQUE")
        reverse = reverse.replace(new, old, 1)
    if reverse != raw or hashlib.sha256(data).hexdigest() != OUTPUT_SHA256:
        raise ValueError("OWNER_CAPITAL_CORRECTION_NOT_QUALIFIED_BYTES")
    compile(data, "connected_enterprise/capital.py", "exec")
    return data

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    args = parser.parse_args()
    data = transform(args.source.read_bytes())
    sys.stdout.buffer.write(data)

if __name__ == "__main__":
    main()
