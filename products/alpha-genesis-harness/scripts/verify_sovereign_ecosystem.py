# SPDX-License-Identifier: Apache-2.0
"""Replay a fresh RC.13 five-application TEST history against a retained head and source."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import sys

def parse_args():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="retained output from qualify_sovereign_ecosystem.py")
    parser.add_argument("--head", required=True, type=Path, help="independently retained native checkpoint")
    parser.add_argument("--trusted-source", required=True, help="independently selected RC.13 foundation source")
    parser.add_argument("--manager", required=True, type=Path, help="source-qualified AGIJobManager checkout")
    return parser.parse_args()


if __name__ == "__main__":
    arguments = parse_args()
    if sys._xoptions.get("pycache_prefix") != os.devnull or not sys.dont_write_bytecode:
        os.execv(sys.executable, [sys.executable, "-B", "-X", f"pycache_prefix={os.devnull}", __file__, *sys.argv[1:]])
    sys.path.insert(0, str(arguments.manager.resolve(strict=True) / "scripts/integrations"))
    from sovereign_foundation_release import prepare_wallet_imports

    prepare_wallet_imports()

from cryptogenesis import sdk, wallet
from qualification.frontier_capture_campaign import campaign_history
from sovereign_compute import frontier_capture, native_jobs, native_sdk, omega_capital


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify(directory, head, trusted_source, manager):
    foundation = manager.verify_foundation_release("rc13", trusted_source)
    report = wallet.read_json(directory / "replay-report.json")
    require(report["foundation"] == foundation and report["head"] == head and head["height"] == 22,
            "Release or certified checkpoint differs from the selection")
    certificate_path = directory / "harness-certificate.json"
    require(sha256(certificate_path.read_bytes()).hexdigest() == report["harness_certificate_sha256"],
            "Retained origin certificate differs from the report")
    certificate = wallet.read_json(certificate_path)
    history = campaign_history(directory / "history", head)
    try:
        parent = frontier_capture.verify(history, head, trusted_source, certificate)
        require(parent["job"] == report["harness_job"] and parent["accounting"]["paid"] == report["harness_paid_test_units"] == 11,
                "Origin settlement differs from the certified Job")
        chain = history.ledger
        require([row["buyer"] for row in report["successors"]] == ["sponsor-2", "sponsor-3"],
                "Select the two original licensed successors")
        purchases = set()
        for row in report["successors"]:
            purchase = row["purchase"]["transaction"]
            purchases.add(purchase)
            agreement = row["agreement"]
            spec = frontier_capture.agreement_id(agreement)
            require(agreement["source"] == trusted_source and agreement["chain_id"] == head["chain_id"],
                    "Successor agreement differs from the independently selected chain or source")
            allocation = omega_capital.inspect(chain, purchase)
            require(allocation["job"] == row["job"] and allocation["basis"]["buyer"] == row["buyer"]
                    and allocation["status"] == "settled"
                    and int(allocation["gross_units"]) == row["sale_test_units"] == 12_000,
                    "Successor funding differs from the certified licence purchase")
            proof = native_sdk.record_proof(chain, "jobs", row["job"])
            job = native_sdk.verify_record_proof(proof, head["state_root"], "jobs", row["job"])
            require(job["spec"] == spec == row["spec"] and job["evidence"] == row["opening"]
                    and native_jobs.payable(job) == row["paid_test_units"] == 3_200
                    and job["escrow"] == row["escrow_test_units"] == 0,
                    "Successor terms or compensation differ from the certified settlement")
        supply = sdk.native_supply(chain)
        require(len(purchases) == 2 and supply == report["native_supply"] and supply["job_escrow"] == "0",
                "Expected two distinct purchases and zero residual Job escrow")
        return {"foundation": foundation, "head": head, "origin_paid_test_units": 11,
                "successors": len(purchases), "successors_paid_test_units": 6_400, "native_supply": supply}
    finally:
        history.close()


def main(args):
    sys.path.insert(0, str(args.manager.resolve(strict=True) / "scripts/integrations"))
    import sovereign_work

    print(json.dumps(verify(args.directory, wallet.read_json(args.head), args.trusted_source, sovereign_work),
                     sort_keys=True, indent=2))


if __name__ == "__main__":
    main(arguments)
