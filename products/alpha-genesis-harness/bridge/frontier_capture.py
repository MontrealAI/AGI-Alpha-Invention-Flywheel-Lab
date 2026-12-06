# SPDX-License-Identifier: Apache-2.0
"""Prepare private Frontier Capture evidence from a source-matched HARNESS workshop."""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
from pathlib import Path
import re
import secrets

from . import workshop
from .adapters import BridgeError, strict_json
from .workflows import RUN, WorkflowService, _regular, digest, require

AGREEMENT = "sovereign.frontier-capture-agreement.v1"
EVIDENCE = "sovereign.frontier-capture-evidence.v1"
PACKET = "frontier.capture-private-handoff.v1"
ROUTE = "native-jobs-v1"
BOUND_ROUTE = "native-jobs-sponsor-bound-v1"
CLASSES = {"FC-D", "FC-I", "FC-C", "FC-S"}
HEXSHA = re.compile(r"[a-f0-9]{64}\Z")
DUAL = re.compile(r"[a-f0-9]{96}:[a-f0-9]{96}\Z")
SOURCE = re.compile(r"[a-f0-9]{40}\Z")
IDENTIFIER = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}\Z")
FIELDS = {"schema", "route", "chain_id", "source", "opportunity", "revision", "reward_class",
          "milestone", "sponsor", "worker", "reviewer", "arbiter", "amount", "expires", "policy", "rights",
          "dependencies"}
REFERENCE_KINDS = {"attribution", "availability", "comparison", "costs"}
MAX_AGREEMENT = 32 * 1024
MAX_SAFE_INT = 2**53 - 1


def _matches(pattern, item):
    return type(item) is str and pattern.fullmatch(item) is not None


def _wire_commit(label, material):
    # The agreement validator admits a strict ASCII, exact-integer subset of the
    # sovereign v1 codec. Other callers pass only fixed maps of hex digests and
    # validated ASCII identifiers. The authoritative native verifier rechecks it.
    encoded = json.dumps(material, sort_keys=True, separators=(",", ":"), ensure_ascii=True,
                         allow_nan=False).encode("ascii")
    message = b"CRYPTOGENESIS/digest/v1\x00sovereign-frontier-capture-" + label.encode("ascii") + b"-v1\x00" + encoded
    return hashlib.sha384(message).hexdigest() + ":" + hashlib.sha3_384(message).hexdigest()


def _agreement(raw):
    require(type(raw) is str and raw.isascii() and len(raw) <= MAX_AGREEMENT,
            "Choose the original bounded native agreement JSON.", "CAPTURE_AGREEMENT")
    try:
        value = strict_json(raw)
    except (BridgeError, RecursionError):
        raise BridgeError("CAPTURE_AGREEMENT", "The native agreement JSON is invalid.") from None
    require(type(value) is dict and set(value) == FIELDS and value["schema"] == AGREEMENT
            and value["route"] in (ROUTE, BOUND_ROUTE),
            "Choose a native Jobs Frontier Capture v1 agreement.", "CAPTURE_AGREEMENT")
    require(all(_matches(DUAL, value[n]) for n in ("chain_id", "opportunity", "revision", "policy", "rights"))
            and _matches(SOURCE, value["source"]) and type(value["reward_class"]) is str
            and value["reward_class"] in CLASSES,
            "The agreement must identify its network, source, policy, rights and reward class.", "CAPTURE_AGREEMENT")
    names = [value[n] for n in ("sponsor", "worker", "reviewer", "arbiter")]
    require(all(_matches(IDENTIFIER, n) for n in [*names, value["milestone"]]) and len(set(names)) == 4,
            "Use distinct native roles and a valid milestone ID.", "CAPTURE_AGREEMENT")
    require(all(type(value[n]) is int and 0 < value[n] <= MAX_SAFE_INT for n in ("amount", "expires")),
            "This client requires positive, exact browser-safe native units and heights.", "CAPTURE_AGREEMENT")
    dependencies = value["dependencies"]
    require(type(dependencies) is list and len(dependencies) <= 16 and all(_matches(DUAL, item) for item in dependencies)
            and dependencies == sorted(set(dependencies)),
            "Agreement dependencies must be sorted unique native commitments.", "CAPTURE_AGREEMENT")
    return value


def _job_id(agreement, entitlement):
    slot = entitlement[:64]
    if agreement["route"] == ROUTE:
        return slot
    # Match native_jobs.bound_id for the validated ASCII principal and slot.
    material = json.dumps(["sovereign-sponsor-bound-job-v1", agreement["sponsor"], slot],
                          separators=(",", ":"), ensure_ascii=True).encode("ascii")
    encoded = base64.b32encode(hashlib.sha256(material).digest()).decode("ascii")
    return "@fc." + encoded.rstrip("=").lower()


def _select(service, run_id):
    require(_matches(RUN, run_id), "Choose a Construction Workshop run ID.", "CAPTURE_RUN")
    state = workshop._state(service, run_id)
    require(workshop.current_evidence(service, state) and state["status"] == "complete"
            and not state["worker_active"] and state["verification"].get("stage") == "final"
            and state["verification"]["passed"],
            "Open a current workshop mission with passing final checks.", "CAPTURE_UNQUALIFIED")
    return state


def _tested_artifacts(state):
    verification = state["verification"]
    names = {check["artifact"] for check in verification["checks"] if check["passed"]}
    return {name: state["artifacts"][name]["sha256"] for name in sorted(names)
            if state["artifacts"][name]["sha256"] == verification["artifact_hashes"].get(name)}


def _summary(service, state):
    docket = workshop._docket(service, state)
    require(docket["status"] == "admitted", "The current workshop evidence needs requalification.", "CAPTURE_UNQUALIFIED")
    requests = service._request_costs(state)
    graph = workshop._graph(state, docket, requests)
    inherited = state["spec"].get("inherited_capability")
    return {
        "run_id": state["id"], "revision": workshop._revision(state),
        "objective": state["objective"], "artifacts": _tested_artifacts(state),
        "acceptance": {"checked": docket["checked"], "passed": docket["accepted"]},
        "graph": {"sha256": digest(graph), "nodes": len(graph["nodes"]), "edges": len(graph["edges"])},
        "requests": len(requests), "unknown_request_costs": sum(row["cost_uncertain"] for row in requests),
        "predecessor": inherited, "status": "LOCAL_TECHNICAL_QUALIFICATION",
    }


def inspect(service, data):
    require(set(data) == {"run_id"}, "Supply only the run ID.", "CAPTURE_INPUT")
    run_id = data["run_id"]
    require(_matches(RUN, run_id), "Choose a Construction Workshop run ID.", "CAPTURE_RUN")
    with service._lock(run_id):
        return _summary(service, _select(service, run_id))


def _retention_record(state, summary, name, material, references):
    # This is a native Flywheel retention record, suitable for its existing
    # store/retrieve functions with the private HARNESS workspace as source root.
    return {
        "instrument": {"path": f"{state['id']}/.objects/{material}", "sha256": material},
        "applicability": {
            "schema_version": 1,
            "conditions": {"scope": state["workshop"]["scope"], "family": state["workshop"]["family"],
                           "source_sha256": digest(state["workshop"]["sources_sha256"])},
            "assumptions": ["Use the published evaluator and check fresh cases for each successor."],
            "uncertainty": "Technical admission covers the recorded local cases. Economic, rights and external verification remain open.",
            "failures": [],
        },
        "generative_operator": {"language": "harness-instrument-v1",
                                "program": {"artifact": name, "run": state["id"], "successor": "workshop"}},
        "provenance": {"run": state["id"], "revision": summary["revision"], "graph_sha256": summary["graph"]["sha256"],
                       "predecessor": summary["predecessor"], "source_identities": state["workshop"]["sources_sha256"]},
        "verification": {"status": "verified-in-scope", "receipt_sha256": digest(state["verification"])},
        "costs": {"complete_cost_known": False, "request_count": summary["requests"],
                  "declaration_sha256": references.get("costs")},
        "exposure": ["private-workspace"], "supersedes": [],
    }


def _successor(service, state, native_agreement, references):
    if native_agreement["reward_class"] != "FC-S":
        return
    parent_id = state["spec"].get("inherited_capability")
    require(_matches(RUN, parent_id) and parent_id != state["id"] and native_agreement["dependencies"]
            and "comparison" in references,
            "Successor evidence needs a current predecessor, native dependency and comparison receipt digest.",
            "CAPTURE_SUCCESSOR")
    parent = _select(service, parent_id)
    workshop.require_compatible(service, state, parent)
    require(any(e["kind"] == "inherited" and e["detail"]["capability_id"] == parent_id
                and e["detail"]["source_spec_hash"] == parent["spec_hash"] for e in state["events"]),
            "The predecessor is missing from the authenticated local event chain.", "CAPTURE_SUCCESSOR")


def prepare(service, data):
    required = {"run_id", "revision", "artifact", "agreement_json", "references"}
    require(required <= set(data) <= required | {"salt"}, "Supply the reviewed run, agreement and evidence references.", "CAPTURE_INPUT")
    run_id = data["run_id"]
    require(_matches(RUN, run_id), "Choose a Construction Workshop run ID.", "CAPTURE_RUN")
    agreement = _agreement(data["agreement_json"])
    references = data["references"]
    require(type(references) is dict and set(references) <= REFERENCE_KINDS
            and all(_matches(HEXSHA, item) for item in references.values()),
            "Supporting materials must use exact SHA-256 digests.", "CAPTURE_INPUT")
    salt = data.get("salt")
    require(salt is None or (_matches(HEXSHA, salt) and salt != "0" * 64),
            "Use a 32-byte hexadecimal disclosure salt.", "CAPTURE_INPUT")
    with service._lock(run_id):
        state = _select(service, run_id)
        summary = _summary(service, state)
        require(data["revision"] == summary["revision"], "The mission changed. Review its current revision.", "CAPTURE_STALE")
        name = data["artifact"]
        require(type(name) is str and name in summary["artifacts"], "Choose an artifact covered by the current checks.", "CAPTURE_ARTIFACT")
        _successor(service, state, agreement, references)
        material = hashlib.sha256(service._read_artifact(state, name)).hexdigest()
        receipts = state["verification"]
        requests = service._request_costs(state)
        record = _retention_record(state, summary, name, material, references) if state["artifacts"][name]["kind"] == "instrument" else None
        require(agreement["reward_class"] != "FC-S" or record is not None,
                "Successor evidence needs a reusable instrument.", "CAPTURE_SUCCESSOR")
        agreement_id = _wire_commit("agreement", agreement)
        entitlement = _wire_commit("entitlement", {key: agreement[key] for key in
                                  ("chain_id", "opportunity", "reward_class", "milestone", "sponsor")})
        commitments = {
            "artifact": material,
            "inputs": digest({"contract": state["spec_hash"], "sources": state["workshop"]["sources_sha256"]}),
            "outputs": digest({"artifact": material, "verification": receipts}),
            "measurements": digest({"verification": receipts, "graph": summary["graph"], "comparison": references.get("comparison")}),
            "costs": digest({"requests": requests, "complete_cost_known": False, "declaration": references.get("costs")}),
            "adverse": digest({"event_chain": summary["revision"], "verification": receipts}),
            "attribution": digest({"worker": agreement["worker"], "rights": agreement["rights"], "declaration": references.get("attribution")}),
            "availability": digest({"workspace": run_id, "mode": "controlled", "declaration": references.get("availability")}),
        }
        # Link the exact serialization used by flywheel.retention.store().
        retention_sha256 = hashlib.sha256(json.dumps(record, sort_keys=True, separators=(",", ":"),
                                                     allow_nan=False).encode()).hexdigest() if record else None
        evidence = {"schema": EVIDENCE, "agreement": agreement_id,
                    **{key: _wire_commit(key, {"sha256": sha}) for key, sha in commitments.items()},
                    "retention": _wire_commit("retention", {"sha256": retention_sha256}) if record else None}
        salt = salt or secrets.token_hex(32)
        return {
            "schema": PACKET, "stage": "PRIVATE_DRAFT", "sovereign_status": "UNVERIFIED",
            "commercial_status": "UNVERIFIED", "agreement": agreement, "evidence": evidence, "salt": salt,
            "agreement_id": agreement_id, "entitlement_id": entitlement, "native_job_id": _job_id(agreement, entitlement),
            "evidence_commitment": _wire_commit("evidence", {"evidence": evidence, "salt": salt}),
            "local": {"run": run_id, "revision": summary["revision"], "graph": summary["graph"],
                      "portable_commitments_sha256": commitments, "references_sha256": references,
                      "local_checks": summary["acceptance"], "complete_cost_known": False},
            "flywheel": {"record": record, "sha256": retention_sha256} if record else None,
        }


def main():
    from .adapters import Runtime
    from .server import LOADED_SOURCE_SHA256

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", type=Path, required=True)
    commands = parser.add_subparsers(dest="action", required=True)
    inspect_parser = commands.add_parser("inspect")
    inspect_parser.add_argument("run")
    prepare_parser = commands.add_parser("prepare")
    prepare_parser.add_argument("run")
    prepare_parser.add_argument("revision")
    prepare_parser.add_argument("artifact")
    prepare_parser.add_argument("agreement", type=Path)
    prepare_parser.add_argument("--references", type=Path)
    prepare_parser.add_argument("--salt")
    args = parser.parse_args()
    service = WorkflowService(Runtime({"local_only": True}), args.workspace, server_source_sha256=LOADED_SOURCE_SHA256)
    try:
        request = {"run_id": args.run}
        if args.action == "inspect":
            value = inspect(service, request)
        else:
            references = strict_json(_regular(args.references, MAX_AGREEMENT)) if args.references else {}
            request.update(revision=args.revision, artifact=args.artifact, references=references,
                           agreement_json=_regular(args.agreement, MAX_AGREEMENT).decode("ascii"), salt=args.salt)
            value = prepare(service, request)
        print(json.dumps(value, ensure_ascii=True, allow_nan=False, indent=2))
    except (BridgeError, UnicodeError) as error:
        parser.exit(2, f"{getattr(error, 'message', 'Choose an agreement in canonical ASCII JSON.')}\n")
    finally:
        service.close()


if __name__ == "__main__":
    main()
