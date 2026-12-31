"""Execute the finite registered DC consequence test and preserve all failures."""
from pathlib import Path
import copy
import hashlib
import json
import time
import numpy as np
from scipy.optimize import linprog

HERE = Path(__file__).resolve().parent
CACHE = HERE / ".cache"


class Grid:
    def __init__(self, model, removed=()):
        self.d = copy.deepcopy(model)
        if self.d.get("dcline"):
            active = [v for v in self.d["dcline"].values() if v.get("br_status")]
            if active:
                raise ValueError("registered construction excludes active HVDC links")
        removed = tuple(int(k) for k in removed)
        if len(set(removed)) != len(removed):
            raise ValueError("repeated removed branch")
        for key in removed:
            branch = self.d["branch"].get(str(key))
            if not branch or not branch.get("br_status"):
                raise ValueError(f"branch {key} is not originally active")
            branch["br_status"] = 0

        self.ids = sorted(self.d["bus"], key=int)
        self.ix = {int(bus): i for i, bus in enumerate(self.ids)}
        self.buses = [self.d["bus"][bus] for bus in self.ids]
        self.gids = sorted(
            (key for key, value in self.d["gen"].items() if value.get("gen_status")),
            key=int,
        )
        self.gens = [self.d["gen"][key] for key in self.gids]
        self.branch_items = [
            (int(key), value)
            for key, value in sorted(self.d["branch"].items(), key=lambda item: int(item[0]))
            if value.get("br_status")
        ]
        self.br = [value for _, value in self.branch_items]
        self.n = len(self.ids)
        self.m = len(self.gens)
        self.base = float(self.d["baseMVA"])
        self.P = np.zeros(self.n)
        for load in self.d["load"].values():
            if load.get("status", 1):
                self.P[self.ix[int(load["load_bus"])]] += float(load["pd"])
        self.G = np.zeros((self.n, self.m))
        for i, generator in enumerate(self.gens):
            self.G[self.ix[int(generator["gen_bus"])], i] = 1
        self.inc = np.zeros((len(self.br), self.n))
        for i, branch in enumerate(self.br):
            self.inc[i, self.ix[int(branch["f_bus"])]] = 1
            self.inc[i, self.ix[int(branch["t_bus"])]] = -1
        self.b = np.array([
            1 / float(branch["br_x"]) / float(branch.get("tap", 1) or 1)
            for branch in self.br
        ])
        self.phase = np.array([float(branch.get("shift", 0)) for branch in self.br])
        self.rate = np.array([float(branch["rate_a"]) for branch in self.br])
        self.refs = [
            i for i, bus in enumerate(self.buses) if int(bus["bus_type"]) == 3
        ] or [0]
        self.genbounds = [
            (float(generator["pmin"]), float(generator["pmax"]))
            for generator in self.gens
        ]
        self.cache = {}

    def _problem(self, extra_injections):
        n_variables = self.n + self.m + extra_injections
        A = np.zeros((self.n, n_variables))
        A[:, : self.n] = self.inc.T @ (self.b[:, None] * self.inc)
        A[:, self.n : self.n + self.m] = -self.G
        equality = -self.P + self.inc.T @ (self.b * self.phase)

        flow = np.zeros((len(self.br), n_variables))
        flow[:, : self.n] = self.b[:, None] * self.inc
        angle = np.zeros((len(self.br), n_variables))
        angle[:, : self.n] = self.inc
        upper_matrix = np.vstack([flow, -flow, angle, -angle])
        upper = np.r_[
            self.rate + self.b * self.phase,
            self.rate - self.b * self.phase,
            [float(branch["angmax"]) for branch in self.br],
            [-float(branch["angmin"]) for branch in self.br],
        ]
        bounds = [(None, None)] * self.n + self.genbounds + [(0, None)] * extra_injections
        for ref in self.refs:
            bounds[ref] = (0, 0)
        return A, equality, upper_matrix, upper, bounds

    def dc(self, target_bus, helper_bus=None):
        target = self.ix[int(target_bus)]
        helper = None if helper_bus is None else self.ix[int(helper_bus)]
        extra = 1 if helper is None else 2
        if extra not in self.cache:
            self.cache[extra] = self._problem(extra)
        base_A, equality, upper_matrix, upper, bounds = self.cache[extra]
        A = base_A.copy()
        target_column = self.n + self.m
        A[target, target_column] = 1
        if helper is not None:
            A[helper, target_column + 1] = 1
        objective = np.zeros(A.shape[1])
        objective[target_column] = -1
        solved = linprog(
            objective,
            A_ub=upper_matrix,
            b_ub=upper,
            A_eq=A,
            b_eq=equality,
            bounds=bounds,
            method="highs",
        )
        if not solved.success:
            return {
                "success": False,
                "status": int(solved.status),
                "message": solved.message,
            }
        return {
            "success": True,
            "target_mw": float(solved.x[target_column] * self.base),
            "helper_mw": 0.0 if helper is None else float(solved.x[target_column + 1] * self.base),
            "equality_error": float(np.max(np.abs(A @ solved.x - equality))),
            "constraint_error": float(max(0.0, np.max(upper_matrix @ solved.x - upper))),
        }


def best_success(rows, key="target_mw"):
    successes = [row for row in rows if row["result"]["success"]]
    return max(successes, key=lambda row: row["result"][key]) if successes else None


def public_result(result):
    return result


def main():
    begun = time.perf_counter()
    registration_path = HERE / "REGISTRATION.json"
    raw_registration = registration_path.read_bytes()
    registration = json.loads(raw_registration)
    hours = registration["holdout_hours"]
    target = registration["target_bus"]
    helper = registration["helper_bus"]
    fixed_branch = registration["fixed_open_branch"]
    request_mw = registration["request_mw"]

    source_identities = json.loads((CACHE / "SOURCE-IDENTITIES.json").read_text())
    identity_by_path = {row["path"]: row for row in source_identities}
    rows = []
    for hour in hours:
        model_path = f"{hour}/maryland_model.json"
        ac_path = f"{hour}/maryland_ac_results.json"
        model = json.loads((CACHE / model_path.replace("/", "-")).read_text())
        branch = model["branch"].get(str(fixed_branch))
        if not branch:
            raise ValueError(f"fixed branch {fixed_branch} absent at {hour}")
        branch_identity = {
            "index": fixed_branch,
            "f_bus": int(branch["f_bus"]),
            "t_bus": int(branch["t_bus"]),
            "br_status": int(branch["br_status"]),
            "br_x": float(branch["br_x"]),
            "rate_a": float(branch["rate_a"]),
            "transformer": bool(branch.get("transformer", False)),
        }

        base = Grid(model)
        direct = base.dc(target)
        fixed = Grid(model, (fixed_branch,)).dc(target)

        switch_rows = []
        for branch_id, _ in base.branch_items:
            result = Grid(model, (branch_id,)).dc(target)
            switch_rows.append({"branch": branch_id, "result": public_result(result)})
        best_switch = best_success(switch_rows)

        relocation_rows = []
        for bus in base.ids:
            result = base.dc(int(bus))
            relocation_rows.append({"bus": int(bus), "result": public_result(result)})
        best_relocation = best_success(relocation_rows)

        companion = base.dc(target, helper)
        failed_switches = [
            {"branch": row["branch"], **row["result"]}
            for row in switch_rows
            if not row["result"]["success"]
        ]
        failed_relocations = [
            {"bus": row["bus"], **row["result"]}
            for row in relocation_rows
            if not row["result"]["success"]
        ]

        fixed_capacity = fixed.get("target_mw") if fixed["success"] else None
        direct_capacity = direct.get("target_mw") if direct["success"] else None
        best_capacity = (
            best_switch["result"]["target_mw"] if best_switch is not None else None
        )
        checks = {
            "direct_solved": direct["success"],
            "fixed_solved": fixed["success"],
            "request_supported": bool(fixed["success"] and fixed_capacity >= request_mw),
            "improves_direct_by_10_percent": bool(
                fixed["success"]
                and direct["success"]
                and fixed_capacity >= 1.10 * direct_capacity
            ),
            "within_10_percent_of_adaptive_best": bool(
                fixed["success"]
                and best_capacity is not None
                and fixed_capacity >= 0.90 * best_capacity
            ),
            "branch_identity_matches": bool(
                branch_identity["f_bus"] == registration["fixed_branch_endpoints"][0]
                and branch_identity["t_bus"] == registration["fixed_branch_endpoints"][1]
                and branch_identity["br_status"] == 1
            ),
        }
        rows.append({
            "hour": hour,
            "source": {
                "model": identity_by_path[model_path],
                "source_ac_result_not_used_by_dc_test": identity_by_path[ac_path],
            },
            "base_demand_mw": float(base.P.sum() * base.base),
            "active_branches": len(base.branch_items),
            "branch_identity": branch_identity,
            "direct_original_topology": direct,
            "primary_fixed_branch_63_open": fixed,
            "adaptive_best_single_opening": best_switch,
            "all_single_opening_failures": failed_switches,
            "companion_bus_80_original_topology": companion,
            "free_relocation_original_topology": best_relocation,
            "all_relocation_failures": failed_relocations,
            "checks": checks,
        })

    baseline_deficient = any(
        row["direct_original_topology"]["success"]
        and row["direct_original_topology"]["target_mw"] < request_mw
        for row in rows
    )
    all_hour_checks = all(all(row["checks"].values()) for row in rows)
    overall_pass = bool(baseline_deficient and all_hour_checks)
    result = {
        "schema": "frontier/robust-connection-passport/v1",
        "registration_sha256": hashlib.sha256(raw_registration).hexdigest(),
        "prospective_verdict": "PASS" if overall_pass else "FAIL",
        "beneficiary_consequence": {
            "scenario": f"fixed-site {request_mw:g} MW additional connection at bus {target}",
            "passport": "ISSUE" if overall_pass else "REFUSE",
            "baseline_deficient_in_at_least_one_hour": baseline_deficient,
            "all_registered_hour_checks_pass": all_hour_checks,
        },
        "hours": rows,
        "cost_accounting": {
            "public_input_bytes": sum(row["bytes"] for row in source_identities),
            "wall_seconds": time.perf_counter() - begun,
            "github_actions_billing": "unknown; depends on repository/account allowance",
            "complete_system_cost": "unknown and unmeasured: construction, protection, reliability, curtailment, switching, legal, transaction, implementation, and lifecycle costs are outside this public model",
        },
        "interpretation_limit": "DC screening on Microsoft GridSFM approximate public snapshots; not an operator study, approval, switching instruction, economic award, or real-project measurement",
    }
    output = HERE / "RESULT.json"
    output.write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps({
        "verdict": result["prospective_verdict"],
        "passport": result["beneficiary_consequence"]["passport"],
        "hours": len(rows),
        "wall_seconds": result["cost_accounting"]["wall_seconds"],
    }))


if __name__ == "__main__":
    main()
