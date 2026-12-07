# SPDX-License-Identifier: Apache-2.0
"""Prepare an unsigned native submission from a HARNESS handoff and an RC.12 checkpoint."""
from __future__ import annotations

import argparse
from pathlib import Path


def prepare_handoff(ledger, packet):
    from sovereign_compute import frontier_capture as capture

    agreement = packet.get("agreement") if type(packet) is dict else None
    if type(agreement) is not dict or agreement.get("route") != capture.BOUND_ROUTE:
        return capture.prepare_handoff(ledger, packet)

    job = capture.job_id(agreement)
    if packet.get("native_job_id") != job:
        raise ValueError("HARNESS handoff does not name the agreement's sponsor-bound native Job")
    # The frozen RC.12 reader expects the entitlement slot in this field.
    # Its proposal builder still verifies the funded Job and uses the actual ID.
    rc12_packet = {**packet, "native_job_id": capture.entitlement_id(agreement)[:64]}
    proposal = capture.prepare_handoff(ledger, rc12_packet)
    if proposal["payload"]["input"]["job"] != job:
        raise ValueError("The unsigned native submission differs from the HARNESS Job")
    return proposal


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("history", type=Path)
    parser.add_argument("handoff", type=Path)
    parser.add_argument("--head", type=Path, required=True, help="independently retained chain and checkpoint")
    args = parser.parse_args(argv)

    try:
        from cryptogenesis.codec import canonical
        from cryptogenesis.wallet import read_json
        from sovereign_compute.frontier_capture import _load_history
    except ImportError:
        parser.exit(2, "Use the Python environment with the verified SOVEREIGN Ω RC.12 release installed.\n")

    try:
        history = _load_history(args.history, read_json(args.head))
        try:
            proposal = prepare_handoff(history.ledger, read_json(args.handoff))
        finally:
            history.close()
    except (KeyError, OSError, TypeError, ValueError) as error:
        parser.exit(2, f"{error}\n")
    print(canonical(proposal).decode("ascii"))


if __name__ == "__main__":
    main()
