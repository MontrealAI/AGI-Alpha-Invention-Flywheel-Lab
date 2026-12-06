# SPDX-License-Identifier: Apache-2.0
"""FRONTIER Ω: run a registered economic-invention campaign using the existing HARNESS.

Only local, permission-bounded construction and revalidation. No financial ledger,
sales authority, generated source execution, or self-certified economic return.
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

from .adapters import Runtime, strict_json
from .instruments import evaluate, validate_instrument
from .proof_to_market import assess
from .services import AccessRuntime
from .workflows import (WorkflowService, _atomic, _regular, digest, encoded,
                        equivalent, filename, portable_digest, require, TERMINAL)

SCHEMA = "frontier-economic-capture/v1"
ID = re.compile(r"[a-z][a-z0-9-]{0,63}\Z")
SHA = re.compile(r"[a-f0-9]{64}\Z")
TOOLSET = {"construct_instrument", "run_instrument", "read_artifact", "write_document", "write_dataset"}
LIMIT = 8 * 1024 * 1024

def text(value, label):
    require(isinstance(value, str) and bool(value.strip()), label + " is required.")
    return value

def exact(obj, keys, label):
    require(isinstance(obj, dict) and set(obj) == set(keys), "Invalid " + label + " fields.")

def public_url(value):
    require(isinstance(value, str), "A primary source URL is required.")
    u = urlsplit(value)
    require(u.scheme == "https" and u.hostname and not u.username and not u.password
            and not u.fragment and u.port in (None, 443), "Use an exact public HTTPS source.")
    return value

def frozen_spec(raw):
    require(isinstance(raw, dict), "Workflow spec must be an object.")
    spec = copy.deepcopy(raw)
    require("inherited_capability" not in spec, "Only the campaign assigns inheritance.")
    require(spec.get("local_only") is True, "Campaigns require explicit local-only model routes.")
    require(isinstance(spec.get("tool_permissions"), list)
            and set(spec["tool_permissions"]) <= TOOLSET, "Unapproved workflow tools.")
    require(isinstance(spec.get("roles"), dict) and "builder" in spec["roles"], "Configure model roles.")
    # Match canonical WorkflowService defaults before checking an existing run's identity.
    spec.setdefault("context", "")
    spec.setdefault("strategy", "actor-critic" if "critic" in spec["roles"] else "single-model")
    require(spec["strategy"] in {"single-model", "actor-critic", "researcher-builder-verifier",
                                 "strategist-economist", "adversarial-review"},
            "Use a single registered construction policy per comparison arm.")
    for key, value in (("max_iterations", 3), ("max_actions", 20),
                       ("max_output_tokens", 2048), ("max_operations", 10000)):
        spec.setdefault(key, value)
    checks(spec.get("acceptance"), "development")
    return spec

def checks(items, label):
    require(isinstance(items, list) and len(items) >= 2, "At least two " + label + " instrument cases are required.")
    ids = set()
    for item in items:
        exact(item, {"kind", "artifact", "input", "expected"}, "instrument case")
        require(item["kind"] == "instrument" and isinstance(item["input"], dict)
                and isinstance(item["expected"], dict) and bool(item["expected"]),
                "Instrument cases require independent expected outputs.")
        filename(item["artifact"])
        # Match the evaluator's numerical equality: 1, 1.0 and negative zero
        # cannot turn a disclosed development input into an unseen holdout.
        key = portable_digest([item["artifact"], item["input"]])
        require(key not in ids, "Duplicate " + label + " input.")
        ids.add(key)
    return ids

def validate(manifest):
    exact(manifest, {"schema", "as_of", "beneficiary", "candidates"}, "campaign")
    require(manifest["schema"] == SCHEMA, "Unsupported campaign schema.")
    as_of = date.fromisoformat(manifest["as_of"])
    text(manifest["beneficiary"], "Beneficiary")
    candidates = manifest["candidates"]
    require(isinstance(candidates, list) and len(candidates) >= 3, "Register at least three different possibilities.")
    ids, outcomes = set(), set()
    for c in candidates:
        exact(c, {"id", "outcome", "successor_outcome", "source", "obstruction",
                  "missing_means", "incumbent_description", "first", "successor",
                  "first_holdout", "successor_holdout", "incumbent_first",
                  "incumbent_successor", "market"}, "candidate")
        ident = c["id"]
        require(isinstance(ident, str) and ID.fullmatch(ident) and ident not in ids, "Invalid or duplicate candidate ID.")
        ids.add(ident)
        for key in ("outcome", "successor_outcome", "obstruction", "missing_means", "incumbent_description"):
            text(c[key], key)
        require(c["outcome"] not in outcomes and c["outcome"] != c["successor_outcome"],
                "Register distinct first and successor outcomes.")
        outcomes.add(c["outcome"])
        s = c["source"]
        exact(s, {"url", "version", "published", "claim", "evidence_sha256"}, "source")
        public_url(s["url"])
        text(s["version"], "Source version")
        text(s["claim"], "Source claim")
        require(date.fromisoformat(s["published"]) <= as_of, "Source date is after registration.")
        require(s["evidence_sha256"] is None or (isinstance(s["evidence_sha256"], str)
                and SHA.fullmatch(s["evidence_sha256"])), "Invalid source evidence digest.")
        f, n = frozen_spec(c["first"]), frozen_spec(c["successor"])
        require(f["objective"] != n["objective"], "Successor must have a distinct objective.")
        require(f["roles"] == n["roles"], "Hold model routes fixed within the successor comparison.")
        dev_f, dev_n = checks(f["acceptance"], "first development"), checks(n["acceptance"], "successor development")
        h_f, h_n = checks(c["first_holdout"], "first holdout"), checks(c["successor_holdout"], "successor holdout")
        require(not ((dev_f | dev_n) & (h_f | h_n) or h_f & h_n), "Holdouts must be disjoint from development and each other.")
        for stage in ("incumbent_first", "incumbent_successor"):
            programs = c[stage]
            require(isinstance(programs, dict), "Incumbent programs must be an object; empty means unmeasured.")
            for name, instrument in programs.items():
                filename(name)
                validate_instrument(instrument)
        require(c["market"].get("desired_result") == c["outcome"], "Market plan must bind the registered outcome.")
        assess(c["market"])
    require(len(encoded(manifest)) <= LIMIT, "Campaign manifest exceeds its input envelope.")
    return manifest

def campaign_dir(service, ident):
    require(isinstance(ident, str) and SHA.fullmatch(ident), "Invalid campaign identity.")
    root = service.root / "economic-capture"
    require(not root.is_symlink(), "Unsafe campaign root.")
    root.mkdir(exist_ok=True, mode=0o700)
    folder = root / ident
    require(not folder.is_symlink(), "Unsafe campaign directory.")
    folder.mkdir(exist_ok=True, mode=0o700)
    return folder

def register(service, manifest):
    manifest = validate(strict_json(encoded(manifest)))
    ident = digest(manifest)
    with service._lock("economic-capture:" + ident):
        path = campaign_dir(service, ident) / "manifest.json"
        if path.exists():
            require(_regular(path, LIMIT) == encoded(manifest), "Frozen campaign changed.")
        else:
            _atomic(path, encoded(manifest))
    return ident

def arm_id(campaign, candidate, arm):
    return "wf_" + digest([SCHEMA, campaign, candidate, arm])[:24]

def execute(service, campaign, candidate, arm, spec, resume=False, *, read_only=False):
    ident = arm_id(campaign, candidate, arm)
    state_path = service.root / ident / "state.json"
    if state_path.exists():
        state = service.get(ident)
        require(state["spec"] == spec, "Run does not match frozen arm.", "WORKFLOW_INTEGRITY")
    else:
        if read_only:
            return None, {"id": ident, "status": "not_executed"}
        state = service.create(spec, _identity=ident)
    if read_only and state["status"] not in TERMINAL:
        return None, {"id": ident, "status": state["status"]}
    if state["status"] in {"paused", "interrupted"}:
        if not resume:
            return None, {"id": ident, "status": state["status"], "requires_explicit_resume": True}
        state = service.resume(ident, background=False)
    while state["status"] == "ready":
        state = service.step(ident)
    if state["status"] not in TERMINAL:
        return None, {"id": ident, "status": state["status"], "requires_explicit_resume": True}
    archive = service.export(ident)
    state = archive["state"]
    # Export originates from the canonical private authenticated workspace, not an imported receipt.
    programs = {}
    for name, meta in state["artifacts"].items():
        if meta["kind"] == "instrument":
            programs[name] = strict_json(archive["files"][name])
    return programs, {"id": ident, "status": state["status"],
            "development_passed": state["verification"]["passed"],
            "export_sha256": archive["sha256"], "event_chain": state["events"][-1]["sha256"],
            "artifact_sha256": {n: m["sha256"] for n, m in state["artifacts"].items() if m["kind"] == "instrument"},
            "model_calls": state["model_calls"], "actions": state["actions"],
            "request_costs": service._request_costs(state),
            "inference_qualifications": [e["detail"].get("qualification") for e in state["events"]
                                        if e["kind"] == "model_completed"],
            "inherited_from": spec.get("inherited_capability")}

def probe(programs, cases, operations):
    rows = []
    for case in cases:
        row = {"case_sha256": digest(case), "artifact": case["artifact"], "passed": False}
        try:
            if programs is None or case["artifact"] not in programs:
                row["reason"] = "MISSING_INSTRUMENT"
            else:
                output = evaluate(programs[case["artifact"]], case["input"], operations)["output"]
                row["actual"] = output
                row["passed"] = equivalent(output, case["expected"])
        except (ValueError, KeyError, TypeError, ArithmeticError) as e:
            row["reason"] = type(e).__name__
        rows.append(row)
    return {"passed": all(r["passed"] for r in rows), "count": len(rows), "cases": rows,
            "scope": "Operator-frozen held-out numerical cases; not external beneficiary acceptance."}

def technical(arm):
    return arm.get("status") == "complete" and arm.get("development_passed") is True and arm.get("holdout", {}).get("passed") is True

def run(service, ident, *, resume=False, read_only=False):
    with service._lock("economic-capture:" + ident):
        folder = campaign_dir(service, ident)
        raw = _regular(folder / "manifest.json", LIMIT)
        manifest = validate(strict_json(raw))
        require(hashlib.sha256(raw).hexdigest() == ident and raw == encoded(manifest),
                "Frozen campaign identity mismatch.", "WORKFLOW_INTEGRITY")
        results, graph, next_tests = [], [], []
        for c in manifest["candidates"]:
            first_spec, next_spec = frozen_spec(c["first"]), frozen_spec(c["successor"])
            first, a = execute(service, ident, c["id"], "s1", first_spec, resume, read_only=read_only)
            result = {"candidate": c["id"], "outcome": c["outcome"], "successor_outcome": c["successor_outcome"], "source": c["source"],
                      "obstruction": c["obstruction"], "missing_means": c["missing_means"],
                      "incumbent_description": c["incumbent_description"], "s1": a,
                      "commercial_plan": assess(c["market"])}
            results.append(result)
            graph.append({"from": "source:" + digest(c["source"]), "to": a["id"], "relation": "registered_hypothesis"})
            if first is None:
                result["decision"] = "HOLD_INTERRUPTED"
                continue
            a["holdout"] = probe(first, c["first_holdout"], first_spec["max_operations"])
            result["incumbent_s1"] = probe(c["incumbent_first"], c["first_holdout"], first_spec["max_operations"])
            if not technical(a):
                result["decision"] = "REJECT_CONSTRUCTION_OR_HOLDOUT"
                continue
            # S1's exact, authenticated, completed artifact is retained in the canonical capability store.
            inherited_spec = dict(next_spec, inherited_capability=a["id"])
            # Same S2 spec, cases, roles, limits, and permissions, without inheritance.
            fresh, b = execute(service, ident, c["id"], "s2-fresh", next_spec, resume, read_only=read_only)
            inherited, d = execute(service, ident, c["id"], "s2-inherited", inherited_spec, resume, read_only=read_only)
            result.update(s2_fresh=b, s2_inherited=d)
            graph.extend([{"from": a["id"], "to": d["id"], "relation": "canonical_capability_inheritance"},
                          {"from": b["id"], "to": d["id"], "relation": "matched_fresh_control"}])
            if fresh is None or inherited is None:
                result["decision"] = "HOLD_INTERRUPTED"
                continue
            for arm, programs in ((b, fresh), (d, inherited)):
                arm["holdout"] = probe(programs, c["successor_holdout"], next_spec["max_operations"])
            result["ordinary_reuse_s2"] = probe(first, c["successor_holdout"], next_spec["max_operations"])
            result["incumbent_s2"] = probe(c["incumbent_successor"], c["successor_holdout"], next_spec["max_operations"])
            if not technical(d):
                result["decision"] = "REJECT_SUCCESSOR"
            elif result["ordinary_reuse_s2"]["passed"] or result["incumbent_s2"]["passed"] or technical(b):
                result["decision"] = "CONTROL_ALSO_ACCEPTS_COST_ADVANTAGE_UNKNOWN"
            else:
                result["decision"] = "PROBE_DIFFERENTIAL_NEEDS_COMPLETE_COST_AND_EXTERNAL_CONTROL"
            # No scoring based on invented revenue: only a next experiment, never adoption.
            if technical(d):
                next_tests.append({"candidate": c["id"], "decision": result["decision"],
                                   "next": "Measure accepted complete outcome against competent human, direct current frontier AI and all feasible alternatives; obtain voluntary beneficiary evidence and independent settlement."})
        receipt = {"schema": "frontier-economic-capture-receipt/v1", "campaign_sha256": ident,
                   "beneficiary": manifest["beneficiary"], "candidates": results,
                   "graph": graph, "next_tests": next_tests,
                   "economic_mvp": "OPEN", "verified_earned_revenue_minor": None,
                   "verified_complete_cost_profit_minor": None, "earned_funded_successor": "NOT_ESTABLISHED",
                   "scope": "Canonical bounded construction and private technical comparisons only; no economic authority or verified commerce."}
        if not read_only:
            _atomic(folder / "receipt.json", encoded(receipt))
        return receipt

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("register", "run"))
    parser.add_argument("--workspace", required=True, type=Path)
    parser.add_argument("--config", required=True, type=Path)
    parser.add_argument("--manifest", type=Path)
    parser.add_argument("--campaign")
    parser.add_argument("--resume-interrupted", action="store_true")
    args = parser.parse_args()
    config = strict_json(_regular(args.config, LIMIT))
    require(config.get("local_only") is True, "Use an explicitly local-only connector configuration.")
    service = WorkflowService(AccessRuntime(Runtime(config), config), args.workspace)
    try:
        if args.action == "register":
            require(args.manifest is not None, "Supply --manifest.")
            result = {"campaign_sha256": register(service, strict_json(_regular(args.manifest, LIMIT)))}
        else:
            result = run(service, args.campaign, resume=args.resume_interrupted)
        # Output contains private case evidence; never auto-publish.
        print(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False))
    finally:
        service.close()

if __name__ == "__main__":
    main()
