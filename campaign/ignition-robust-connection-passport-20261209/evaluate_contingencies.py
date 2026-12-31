"""Prospectively test the fixed construction over every source N-1 branch contingency."""
from pathlib import Path
import hashlib
import json
import time
from evaluate import Grid, best_success

HERE = Path(__file__).resolve().parent
CACHE = HERE / ".cache"


def main():
    begun = time.perf_counter()
    registration_raw = (HERE / "CONTINGENCY-REGISTRATION.json").read_bytes()
    registration = json.loads(registration_raw)
    identities = json.loads((CACHE / "CONTINGENCY-SOURCE-IDENTITIES.json").read_text())
    identity_by_path = {row["path"]: row for row in identities}
    target = registration["target_bus"]
    helper = registration["helper_bus"]
    fixed_branch = registration["fixed_open_branch"]
    request_mw = registration["request_mw"]
    hour_results = []

    for hour in registration["source_hours"]:
        model_name = f"{hour}/maryland_model.json"
        ac_name = f"{hour}/maryland_ac_results.json"
        model = json.loads((CACHE / model_name.replace("/", "-")).read_text())
        source_grid = Grid(model)
        active = [branch_id for branch_id, _ in source_grid.branch_items]
        if fixed_branch not in active:
            raise ValueError(f"fixed branch absent or inactive at {hour}")
        branch = model["branch"][str(fixed_branch)]
        if [int(branch["f_bus"]), int(branch["t_bus"])] != registration["fixed_branch_endpoints"]:
            raise ValueError(f"fixed branch endpoint mismatch at {hour}")

        rows = []
        for outage in active:
            if outage == fixed_branch:
                continue
            direct = Grid(model, (outage,)).dc(target)
            primary = Grid(model, (fixed_branch, outage)).dc(target)
            companion = Grid(model, (outage,)).dc(target, helper)
            direct_capacity = direct.get("target_mw")
            primary_capacity = primary.get("target_mw")
            checks = {
                "primary_solved": primary["success"],
                "request_supported": bool(primary["success"] and primary_capacity >= request_mw),
                "improves_direct_by_10_percent": bool(
                    primary["success"]
                    and (
                        not direct["success"]
                        or primary_capacity >= 1.10 * direct_capacity
                    )
                ),
            }
            rows.append({
                "outage_branch": outage,
                "direct_original_topology": direct,
                "primary_fixed_branch_63_open": primary,
                "companion_bus_80_original_topology": companion,
                "checks": checks,
            })

        failed_primary = [row for row in rows if not row["primary_fixed_branch_63_open"]["success"]]
        if failed_primary:
            worst = min(failed_primary, key=lambda row: row["outage_branch"])
        else:
            worst = min(
                rows,
                key=lambda row: row["primary_fixed_branch_63_open"]["target_mw"],
            )
        worst_outage = worst["outage_branch"]

        corrective_rows = []
        for candidate in active:
            if candidate in (fixed_branch, worst_outage):
                continue
            result = Grid(model, (fixed_branch, worst_outage, candidate)).dc(target)
            corrective_rows.append({"additional_open_branch": candidate, "result": result})
        best_corrective = best_success(corrective_rows)

        relocation_grid = Grid(model, (worst_outage,))
        relocation_rows = [
            {"bus": int(bus), "result": relocation_grid.dc(int(bus))}
            for bus in relocation_grid.ids
        ]
        best_relocation = best_success(relocation_rows)

        hour_results.append({
            "hour": hour,
            "source": {
                "model": identity_by_path[model_name],
                "source_ac_result_not_used_by_dc_test": identity_by_path[ac_name],
            },
            "base_demand_mw": float(source_grid.P.sum() * source_grid.base),
            "active_branches": len(active),
            "contingencies_tested": len(rows),
            "all_contingencies": rows,
            "failed_primary_solves": [
                {
                    "outage_branch": row["outage_branch"],
                    **row["primary_fixed_branch_63_open"],
                }
                for row in failed_primary
            ],
            "worst_primary_contingency": worst,
            "worst_case_adaptive_corrective_search": {
                "candidates_tested": len(corrective_rows),
                "best": best_corrective,
                "failed_solves": [
                    {"additional_open_branch": row["additional_open_branch"], **row["result"]}
                    for row in corrective_rows
                    if not row["result"]["success"]
                ],
            },
            "worst_case_free_relocation": {
                "buses_tested": len(relocation_rows),
                "best": best_relocation,
                "failed_solves": [
                    {"bus": row["bus"], **row["result"]}
                    for row in relocation_rows
                    if not row["result"]["success"]
                ],
            },
            "all_contingencies_pass": all(all(row["checks"].values()) for row in rows),
        })

    total_contingencies = sum(row["contingencies_tested"] for row in hour_results)
    overall = all(row["all_contingencies_pass"] for row in hour_results)
    result = {
        "schema": "frontier/contingent-connection-passport/v1",
        "registration_sha256": hashlib.sha256(registration_raw).hexdigest(),
        "prospective_verdict": "PASS" if overall else "FAIL",
        "passport": "ISSUE" if overall else "REFUSE",
        "beneficiary_consequence": (
            f"fixed-site {request_mw:g} MW additional connection at bus {target} "
            "under every registered single source-branch contingency"
        ),
        "hours": hour_results,
        "total_contingencies_tested": total_contingencies,
        "cost_accounting": {
            "public_input_bytes": sum(row["bytes"] for row in identities),
            "wall_seconds": time.perf_counter() - begun,
            "execution_venue": "independent authorized runner; reproducible with pinned Python requirements",
            "github_actions_billing": "not incurred by this independent execution",
            "complete_system_cost": "unknown and unmeasured: construction, protection, dynamic stability, voltage/reactive support, curtailment, switching, legal, transaction, implementation, and lifecycle costs",
        },
        "interpretation_limit": "DC contingency screening on two Microsoft GridSFM approximate public snapshots; not an operator-grade N-1 study, approval, switching instruction, economic award, or physical measurement",
    }
    (HERE / "CONTINGENCY-RESULT.json").write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps({
        "verdict": result["prospective_verdict"],
        "passport": result["passport"],
        "hours": len(hour_results),
        "contingencies": total_contingencies,
        "wall_seconds": result["cost_accounting"]["wall_seconds"],
    }))


if __name__ == "__main__":
    main()
