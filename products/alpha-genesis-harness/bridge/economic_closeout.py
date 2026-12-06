# SPDX-License-Identifier: Apache-2.0
"""Private reviewer-attested closeout of an actual economic cycle; no transaction authority.

The trusted human reviewer authenticates underlying reality. This module verifies
signatures, evidence identity, bindings, chronology and arithmetic, not truth of
bank records or whether an ostensibly independent reviewer is actually independent.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from datetime import date, datetime
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from cryptography.exceptions import InvalidSignature

from .adapters import Runtime, strict_json
from .services import AccessRuntime
from .workflows import WorkflowService, _regular, digest, require
from .economic_capture import LIMIT, exact, run, technical, text

SCHEMA = "frontier-economic-cycle-attestation/v1"
ROUTES = {"pre_advance", "human_conventional", "direct_current_ai", "other_best"}
COSTS = {"discovery", "failed_work", "inference", "compute", "tools",
         "construction", "acquisition", "verification", "delivery", "support",
         "maintenance", "financing", "fees_tax", "other"}
SHA = re.compile(r"[0-9a-f]{64}\Z")
TOKEN = re.compile(r"[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}\Z")
ROLES = {"beneficiary_contract", "beneficiary_acceptance", "settlement",
         "complete_costs", "rights", "matched_comparison", "advance",
         "earned_investment", "causal_comparison", "inference_provenance"}

def time(value):
    result = datetime.fromisoformat(value)
    require(result.tzinfo is not None and result.utcoffset() is not None, "Use timezone-aware actual timestamps.")
    return result

def minor(value):
    require(type(value) is int and value >= 0, "Complete costs require nonnegative exact minor units.")
    return value

def token(value):
    require(isinstance(value, str) and TOKEN.fullmatch(value), "Invalid evidence identity.")
    return value

def sha(value):
    require(isinstance(value, str) and SHA.fullmatch(value), "Invalid SHA256 identity.")
    return value

def read_index(root, rows):
    require(isinstance(rows, list) and rows and len(rows) <= 100, "Provide private evidence records.")
    require(not any(p.is_symlink() for p in [root, *root.parents]), "Unsafe evidence directory.")
    index, hashes = {}, {}
    for row in rows:
        exact(row, {"id", "file", "sha256", "origin", "role"}, "evidence")
        ident, origin = token(row["id"]), token(row["origin"])
        require(ident not in index and row["role"] in ROLES, "Duplicate or unknown evidence identity.")
        name = token(row["file"])
        require(name not in {".", ".."}, "Unsafe evidence filename.")
        raw = _regular(root / name, LIMIT)
        h = sha(row["sha256"])
        require(bool(raw) and hashlib.sha256(raw).hexdigest() == h, "Evidence bytes changed.")
        require(h not in hashes, "A raw record cannot serve as multiple distinct evidence records.")
        hashes[h] = origin
        index[ident] = row
    return index

def source(index, ident, role, *, origin=None, excluded=()):
    require(isinstance(ident, str) and ident in index, "Missing " + role + " source.")
    item = index[ident]
    require(item["role"] == role and (origin is None or item["origin"] == origin)
            and item["origin"] not in excluded, "Wrong source authority for " + role + ".")
    return item

def comparison(index, row, reviewer, operator):
    exact(row, {"accepted", "cost_minor", "elapsed_seconds", "source"}, "comparison")
    require(type(row["accepted"]) is bool, "Comparison acceptance must be explicit.")
    minor(row["cost_minor"])
    minor(row["elapsed_seconds"])
    source(index, row["source"], "matched_comparison", excluded=(reviewer, operator))
    return row

def delivery(index, row, operator, reviewer):
    exact(row, {"outcome", "beneficiary", "artifact_sha256", "contract", "acceptance", "settlement",
                "settlement_id", "costs_source", "rights", "contracted_at", "accepted_at", "settled_at",
                "budget_minor", "deadline", "collected_minor", "refunds_minor", "restricted_minor",
                "reserved_obligations_minor", "costs", "elapsed_seconds"}, "delivery")
    text(row["outcome"], "Outcome")
    beneficiary = token(row["beneficiary"])
    require(beneficiary not in (operator, reviewer), "Use an independent consenting beneficiary.")
    sha(row["artifact_sha256"])
    contract = source(index, row["contract"], "beneficiary_contract", origin=beneficiary)
    accept = source(index, row["acceptance"], "beneficiary_acceptance", origin=beneficiary)
    settled = source(index, row["settlement"], "settlement", excluded=(beneficiary, operator, reviewer))
    source(index, row["costs_source"], "complete_costs", excluded=(reviewer,))
    source(index, row["rights"], "rights", excluded=(reviewer,))
    token(row["settlement_id"])
    start, accepted, settled_at, deadline = map(time, (row["contracted_at"], row["accepted_at"], row["settled_at"], row["deadline"]))
    require(start < accepted <= settled_at and accepted <= deadline and start < deadline, "Delivery or settlement chronology fails.")
    require(minor(row["elapsed_seconds"]) > 0 and row["elapsed_seconds"] == int((accepted-start).total_seconds()),
            "Elapsed delivery time must match the contracted-to-accepted interval.")
    require(set(row["costs"]) == COSTS, "Complete cost categories required.")
    costs = sum(minor(v) for v in row["costs"].values())
    collected, refunds, restricted, reserved = [minor(row[k]) for k in
        ("collected_minor", "refunds_minor", "restricted_minor", "reserved_obligations_minor")]
    require(collected > 0 and refunds + restricted <= collected, "No positive cleared unrestricted proceeds.")
    require(costs <= minor(row["budget_minor"]), "Complete delivery exceeds the registered budget.")
    require(collected - refunds - costs > 0, "No positive complete-cost realized surplus.")
    available = collected - refunds - costs - restricted - reserved
    require(available > 0, "No available earned surplus after restrictions and obligations.")
    return {"cost_minor": costs, "net_minor": collected-refunds-costs, "available_minor": available,
            "settlement_sha256": settled["sha256"], "settlement_origin": settled["origin"],
            "contract_sha256": contract["sha256"], "acceptance_sha256": accept["sha256"]}

def assess(packet, receipt, directory):
    """Check structure and arithmetic only; this entry point authenticates no reviewer."""
    exact(packet, {"schema", "scope", "currency", "campaign_sha256", "receipt_sha256", "candidate",
                   "operator", "reviewer", "reviewed_at", "attestation", "evidence", "advance",
                   "s1", "s2", "comparisons_s1", "comparisons_s2", "minimum_advantage_minor",
                   "investment"}, "attestation")
    require(packet["schema"] == SCHEMA and packet["scope"] in {"actual", "fixture"}, "Unknown evidence scope.")
    require(packet["operator"] == "montreal-ai", "Unexpected productive asset operator.")
    reviewer = token(packet["reviewer"])
    require(reviewer != packet["operator"], "Independent reviewer required.")
    require(isinstance(packet["currency"], str) and re.fullmatch("[A-Z]{3}", packet["currency"]), "One common currency required.")
    require(packet["campaign_sha256"] == receipt["campaign_sha256"] and packet["receipt_sha256"] == digest(receipt),
            "Review must bind current authenticated technical receipt.")
    candidate = next((c for c in receipt["candidates"] if c["candidate"] == packet["candidate"]), None)
    require(candidate is not None and all(technical(candidate.get(a, {})) for a in ("s1", "s2_inherited")),
            "Both constructed and inherited technical arms must pass.")
    require(packet["currency"] == candidate["commercial_plan"]["currency"],
            "Closeout currency must match the frozen campaign; no currency conversion is implied.")
    require(candidate["s2_inherited"]["inherited_from"] == candidate["s1"]["id"], "Missing canonical inheritance.")
    # Identical retained bytes must be present in the accepted S2 outcome. Modified
    # descendants may be valuable, but this closeout only qualifies exact reuse.
    a, b = packet["s1"], packet["s2"]
    require(a["artifact_sha256"] in candidate["s1"]["artifact_sha256"].values()
            and a["artifact_sha256"] in candidate["s2_inherited"]["artifact_sha256"].values()
            and b["artifact_sha256"] in candidate["s2_inherited"]["artifact_sha256"].values(),
            "Delivery does not bind the retained and successor assets.")
    # Require the exact predecessor artifact to be exercised by the accepted
    # held-out successor, not merely copied into the successor inventory.
    for arm, expected in (("s1", a["artifact_sha256"]), ("s2_inherited", a["artifact_sha256"]), ("s2_inherited", b["artifact_sha256"])):
        names = {name for name, h in candidate[arm]["artifact_sha256"].items() if h == expected}
        exercised = {row["artifact"] for row in candidate[arm]["holdout"]["cases"] if row["passed"] is True}
        require(bool(names & exercised), "Attested artifact was not exercised by the passed holdout.")
    require(a["outcome"] == candidate["outcome"] and b["outcome"] == candidate["successor_outcome"]
            and a["outcome"] != b["outcome"], "Successor must be a distinct registered accepted activity.")
    index = read_index(directory, packet["evidence"])
    require(all(v["origin"] != reviewer for v in index.values()), "Reviewer must not originate the underlying records.")
    flags = packet["attestation"]
    exact(flags, {"authentic_records", "voluntary_acceptance", "rights_controlled",
                  "complete_costs", "matched_complete_alternatives", "causal_earned_funding",
                  "causal_inheritance", "live_inference", "independent_reviewer"}, "reviewer confirmations")
    require(all(v is True for v in flags.values()), "Reviewer has not confirmed all acceptance predicates.")
    advance = packet["advance"]
    exact(advance, {"source", "provenance", "published_at", "before_advance_control"}, "advance")
    advance_record = source(index, advance["source"], "advance", excluded=(packet["operator"], reviewer))
    source(index, advance["provenance"], "inference_provenance", excluded=(reviewer,))
    require(advance["before_advance_control"] == "pre_advance"
            and time(advance["published_at"]) <= time(a["contracted_at"])
            and time(advance["published_at"]).date() == date.fromisoformat(candidate["source"]["published"]),
            "Advance timing or frozen source date mismatch.")
    frozen_source = candidate["source"]["evidence_sha256"]
    if frozen_source is not None or packet["scope"] == "actual":
        require(frozen_source is not None and advance_record["sha256"] == frozen_source,
                "Actual advance evidence must match the source bytes frozen before campaign execution.")
    s1 = delivery(index, a, packet["operator"], reviewer)
    s2 = delivery(index, b, packet["operator"], reviewer)
    require(a["settlement_id"] != b["settlement_id"] and s1["settlement_sha256"] != s2["settlement_sha256"]
            and s1["contract_sha256"] != s2["contract_sha256"] and s1["acceptance_sha256"] != s2["acceptance_sha256"],
            "Cannot reuse a settlement to count two outcomes.")
    require(time(a["settled_at"]) < time(b["accepted_at"]) <= time(b["settled_at"]) <= time(packet["reviewed_at"]),
            "Review must follow both settled deliveries.")
    minimum = minor(packet["minimum_advantage_minor"])
    require(minimum > 0, "A positive materiality threshold is required.")
    for field, names in (("comparisons_s1", ROUTES), ("comparisons_s2", {"fresh", "ordinary_reuse", "without_earned_funds"})):
        exact(packet[field], names, field)
        for c in packet[field].values():
            comparison(index, c, reviewer, packet["operator"])
    def feasible(route, row):
        return route["accepted"] and route["cost_minor"] <= row["budget_minor"] and route["elapsed_seconds"] <= int((time(row["deadline"])-time(row["contracted_at"])).total_seconds())
    def material_advantage(routes, actual, row):
        # If alternatives are feasible, require a measured positive cost advantage;
        # if none are feasible, an accepted within-budget/deadline outcome crosses a threshold.
        return all(not feasible(c, row) or c["cost_minor"] - actual["cost_minor"] >= minimum for c in routes.values())
    require(not feasible(packet["comparisons_s1"]["pre_advance"], a)
            and material_advantage(packet["comparisons_s1"], s1, a),
            "Newly attainable outcome and material comparative advantage not established.")
    require(material_advantage(packet["comparisons_s2"], s2, b)
            and not feasible(packet["comparisons_s2"]["without_earned_funds"], b),
            "Causal earned-funded successor not established.")
    inv = packet["investment"]
    exact(inv, {"amount_minor", "spent_at", "source", "causal_source", "from_settlement_id",
                "included_s2_cost_category"}, "investment")
    source(index, inv["source"], "earned_investment", excluded=(reviewer,))
    source(index, inv["causal_source"], "causal_comparison", excluded=(reviewer, packet["operator"]))
    require(inv["from_settlement_id"] == a["settlement_id"] and 0 < minor(inv["amount_minor"]) <= s1["available_minor"]
            and time(a["settled_at"]) <= time(inv["spent_at"]) < time(b["accepted_at"])
            and inv["included_s2_cost_category"] in COSTS
            and inv["amount_minor"] <= b["costs"][inv["included_s2_cost_category"]],
            "Investment must be from actual available earnings, chronologically traced and included in S2 cost once.")
    qualifications = [candidate[arm].get("inference_qualifications", []) for arm in ("s1", "s2_inherited")]
    # Only this known configured live response label can pass the software gate;
    # the independent reviewer must still establish the actual inference provenance.
    fixture = packet["scope"] == "fixture" or any(not qs or any(q != "LIVE_RESPONSE_NOT_INDEPENDENT_VERIFICATION" for q in qs) for qs in qualifications)
    return {"economic_mvp": "OPEN_FIXTURE_OR_UNCONFIRMED_INFERENCE" if fixture else "OPEN_UNSIGNED_ATTESTATION",
            "currency": packet["currency"], "s1": s1, "s2": s2, "investment_minor": inv["amount_minor"],
            "combined_net_minor": s1["net_minor"]+s2["net_minor"],
            # S2 costs already include the earned-funded investment. Subtracting
            # that transfer again would understate the two-delivery surplus.
            "combined_available_surplus_minor": s1["available_minor"]+s2["available_minor"],
            "controlled_asset_sha256": sorted({a["artifact_sha256"], b["artifact_sha256"]}),
            "asset_valuation_minor": None, "reviewer": reviewer,
            "receipt_sha256": digest(receipt), "reviewer_signature_verified": False,
            "external_action_authorized": False,
            "scope": "Unsigned structure and arithmetic assessment only; no reviewer authentication or independently observed commercial reality."}

def review(raw, signature, public_key, trusted_key_sha256, receipt, directory):
    sha(trusted_key_sha256)
    require(len(public_key) == 32 and hashlib.sha256(public_key).hexdigest() == trusted_key_sha256,
            "Reviewer key must match independently owner-approved fingerprint.")
    require(len(signature) == 64, "Invalid detached signature.")
    try:
        Ed25519PublicKey.from_public_bytes(public_key).verify(signature, raw)
    except InvalidSignature:
        raise ValueError("Independent reviewer signature rejected.") from None
    result = assess(strict_json(raw), receipt, directory)
    result["reviewer_signature_verified"] = True
    if result["economic_mvp"] == "OPEN_UNSIGNED_ATTESTATION":
        result["economic_mvp"] = "REVIEWER_ATTESTED_COMPLETE_CYCLE"
    result["scope"] = ("Authenticated reviewer attestation; independently observed commercial reality, asset control and funding causality "
                       "depend on the trusted reviewer's reconciliation of actual source records, including other funding and uses of earnings. "
                       "Reported surplus is not an audited current account balance. Asset control does not imply exclusive ownership or valuation. "
                       "Not a guarantee of general economic asymmetry or future returns.")
    return result

def main():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ("workspace", "config", "packet", "signature", "reviewer_key", "evidence_dir"):
        p.add_argument("--"+name.replace("_","-"), type=Path, required=True)
    p.add_argument("--campaign", required=True)
    p.add_argument("--trusted-key-sha256", required=True, help="Separately owner-approved reviewer fingerprint; never read from packet.")
    args = p.parse_args()
    config = strict_json(_regular(args.config, LIMIT))
    require(config.get("local_only") is True, "Explicit local-only configuration required.")
    service = WorkflowService(AccessRuntime(Runtime(config), config), args.workspace)
    try:
        receipt = run(service, args.campaign, read_only=True)
        result = review(_regular(args.packet, LIMIT), _regular(args.signature, 64),
                        _regular(args.reviewer_key, 32), args.trusted_key_sha256, receipt, args.evidence_dir)
        print(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False))
    finally:
        service.close()

if __name__ == "__main__":
    main()
