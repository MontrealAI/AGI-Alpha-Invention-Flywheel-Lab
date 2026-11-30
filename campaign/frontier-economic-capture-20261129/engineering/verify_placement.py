#!/usr/bin/env python3
"""Authored, independently constructed acceptance cases for the plane-mate probe.

Freeze cases before importing the candidate. This is a public-spec software check,
not a blind benchmark, requester acceptance, physical validation or economic proof.
The verifier uses ordinary Python geometry, not the candidate's numerical helpers.
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import importlib.util
import json
import math
from pathlib import Path
import random
import sys
import time


SCHEMA = "frontier-ifc-plane-probe/v1"
CASE_SCHEMA = "frontier-ifc-plane-cases/v1"
RESULT_SCHEMA = "frontier-ifc-plane-verification/v1"
SEED = 20261129
DIRECTORY = Path(__file__).resolve().parent
I3 = [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]


def transpose(a):
    return [list(row) for row in zip(*a)]


def dot(a, b):
    return math.fsum(x * y for x, y in zip(a, b))


def mv(a, x):
    return [dot(row, x) for row in a]


def mm(a, b):
    columns = transpose(b)
    return [[dot(row, column) for column in columns] for row in a]


def add(a, b):
    return [x + y for x, y in zip(a, b)]


def sub(a, b):
    return [x - y for x, y in zip(a, b)]


def unit(v):
    scale = max(abs(x) for x in v)
    if not math.isfinite(scale) or scale == 0.0:
        raise ValueError("invalid normal in verifier input")
    scaled = [x / scale for x in v]
    size = math.sqrt(dot(scaled, scaled))
    return [x / size for x in scaled]


def cross(a, b):
    return [a[1] * b[2] - a[2] * b[1],
            a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0]]


def angle(a, b):
    a, b = unit(a), unit(b)
    return math.atan2(math.sqrt(dot(cross(a, b), cross(a, b))), dot(a, b))


def pose(rotation, translation):
    return [list(rotation[i]) + [translation[i]] for i in range(3)] + [[0.0, 0.0, 0.0, 1.0]]


def random_rotation(rng):
    values = [rng.gauss(0.0, 1.0) for _ in range(4)]
    length = math.sqrt(dot(values, values))
    w, x, y, z = [v / length for v in values]
    return [[1 - 2 * (y*y + z*z), 2 * (x*y - z*w), 2 * (x*z + y*w)],
            [2 * (x*y + z*w), 1 - 2 * (x*x + z*z), 2 * (y*z - x*w)],
            [2 * (x*z - y*w), 2 * (y*z + x*w), 1 - 2 * (x*x + y*y)]]


def mate(name, source_point, source_normal, target_point, target_normal, offset):
    return {"name": name, "source": {"point": source_point, "normal": source_normal},
            "target": {"point": target_point, "normal": target_normal}, "offset": offset}


def base_spec():
    # Width/depth/height are authored geometry, not a supplied customer's cabinet.
    return {"schema": SCHEMA, "length_unit": "m", "linear_tolerance": 1e-6,
            "angular_tolerance_rad": 1e-6,
            "mates": [
                mate("back_to_wall", [0.0, -0.275, 0.0], [0.0, -1.0, 0.0],
                     [0.0, 0.0, 0.0], [0.0, 1.0, 0.0], 0.0),
                mate("bottom_above_floor", [0.0, 0.0, -0.35], [0.0, 0.0, -1.0],
                     [0.0, 0.0, 0.0], [0.0, 0.0, 1.0], 0.1),
                mate("left_neighbour_gap", [-0.3, 0.0, 0.0], [-1.0, 0.0, 0.0],
                     [0.0, 0.0, 0.0], [1.0, 0.0, 0.0], 0.002)]}


def in_mm(spec):
    spec = copy.deepcopy(spec)
    spec["length_unit"] = "mm"
    spec["linear_tolerance"] *= 1000.0
    for item in spec["mates"]:
        item["offset"] *= 1000.0
        for side in ("source", "target"):
            item[side]["point"] = [x * 1000.0 for x in item[side]["point"]]
    return spec


def case(name, spec, status, expected_pose=None, note=""):
    result = {"id": name, "input": spec, "expected_status": status, "note": note}
    if expected_pose is not None:
        result["expected_transform_m"] = expected_pose
    return result


def generate_cases():
    base = base_spec()
    translation = [0.302, 0.275, 0.45]
    expected = pose(I3, translation)
    cases = [case("cabinet_public_offsets_m", base, "solved", expected),
             case("cabinet_public_offsets_mm", in_mm(base), "solved", expected)]
    rng = random.Random(SEED)
    for number in range(24):
        world = random_rotation(rng)
        local = random_rotation(rng)
        world_shift = [rng.uniform(-5.0, 5.0) for _ in range(3)]
        local_shift = [rng.uniform(-1.0, 1.0) for _ in range(3)]
        changed = copy.deepcopy(base)
        for item in changed["mates"]:
            item["source"]["point"] = add(mv(local, item["source"]["point"]), local_shift)
            item["source"]["normal"] = mv(local, item["source"]["normal"])
            item["target"]["point"] = add(mv(world, item["target"]["point"]), world_shift)
            item["target"]["normal"] = mv(world, item["target"]["normal"])
        expected_rotation = mm(world, transpose(local))
        expected_translation = sub(add(mv(world, translation), world_shift),
                                   mv(expected_rotation, local_shift))
        if number % 2:
            changed = in_mm(changed)
        cases.append(case(f"world_local_frames_{number + 1:02d}", changed, "solved",
                          pose(expected_rotation, expected_translation),
                          "Authored seeded world and local-frame change; same physical placement."))

    redundant = copy.deepcopy(base)
    repeated = copy.deepcopy(redundant["mates"][0])
    repeated["name"] = "redundant_back"
    redundant["mates"].append(repeated)
    cases.append(case("compatible_duplicate_mate", redundant, "solved", expected))
    front = copy.deepcopy(base)
    front["mates"].append(mate("opposite_front", [0.0, 0.275, 0.0], [0.0, 1.0, 0.0],
                               [0.0, 0.55, 0.0], [0.0, -1.0, 0.0], 0.0))
    cases.append(case("compatible_opposing_mate", front, "solved", expected))

    tangential = copy.deepcopy(base)
    tangential["mates"][0]["target"]["point"] = [10.0, 0.0, 12.0]
    tangential["mates"][1]["target"]["point"] = [23.0, -17.0, 0.0]
    tangential["mates"][2]["target"]["point"] = [0.0, -8.0, 24.0]
    tangential["mates"][0]["source"]["point"] = [-11.0, -0.275, 6.0]
    tangential["mates"][1]["source"]["point"] = [3.0, 8.0, -0.35]
    tangential["mates"][2]["source"]["point"] = [-0.3, 18.0, -20.0]
    cases.append(case("plane_origins_are_not_point_constraints", tangential, "solved", expected))
    scaled = copy.deepcopy(base)
    for item, magnitude in zip(scaled["mates"], (2.0, 0.25, 9.0)):
        item["source"]["normal"] = [x * magnitude for x in item["source"]["normal"]]
        item["target"]["normal"] = [x * magnitude * 0.3 for x in item["target"]["normal"]]
    cases.append(case("nonunit_normals", scaled, "solved", expected))
    for magnitude, label in ((1e200, "large"), (1e-200, "small")):
        scaled = copy.deepcopy(base)
        for item in scaled["mates"]:
            for side in ("source", "target"):
                item[side]["normal"] = [x * magnitude for x in item[side]["normal"]]
        cases.append(case(f"finite_{label}_normal_magnitude", scaled, "solved", expected,
                          "Normal magnitude does not change an oriented plane; nonzero finite inputs."))

    conflict = copy.deepcopy(redundant)
    conflict["mates"][-1]["offset"] = 0.005
    cases.append(case("contradictory_offsets", conflict, "conflict"))
    conflict = copy.deepcopy(base)
    conflict["mates"][0]["target"]["normal"] = [0.2, 1.0, 0.0]
    cases.append(case("contradictory_normal_angles", conflict, "conflict"))
    reflected = copy.deepcopy(base)
    mirror = [[-1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]]
    for item in reflected["mates"]:
        item["target"]["point"] = mv(mirror, item["target"]["point"])
        item["target"]["normal"] = mv(mirror, item["target"]["normal"])
    cases.append(case("reflection_is_not_rigid_rotation", reflected, "conflict"))

    one = copy.deepcopy(base)
    one["mates"] = one["mates"][:1]
    cases.append(case("one_plane_underconstrained", one, "underconstrained"))
    two = copy.deepcopy(base)
    two["mates"] = two["mates"][:2]
    cases.append(case("two_nonparallel_planes_underconstrained", two, "underconstrained"))
    parallel = copy.deepcopy(front)
    parallel["mates"] = [parallel["mates"][0], parallel["mates"][-1]]
    cases.append(case("two_parallel_planes_underconstrained", parallel, "underconstrained"))
    for epsilon, status, label in ((1e-10, "underconstrained", "unresolved"),
                                   (1e-3, "solved", "resolved")):
        nearly = copy.deepcopy(base)
        nearly["mates"] = []
        exact_translation = [0.2, -0.3, 0.4]
        for i, normal in enumerate(([1.0, 0.0, 0.0], [1.0, epsilon, 0.0], [1.0, 0.0, epsilon])):
            nearly["mates"].append(mate(f"near_parallel_{i}", [0.0, 0.0, 0.0], normal,
                                         exact_translation, [-x for x in normal], 0.0))
        cases.append(case("near_degenerate_" + label, nearly, status,
                          pose(I3, exact_translation) if status == "solved" else None,
                          "Rank policy uses angular tolerance as the relative singular-value cutoff."))

    # JSON cannot portably carry NaN/Infinity. These mutations are applied only in
    # memory after loading the frozen finite fixture; all failure reports remain JSON.
    mutations = [
        ("nan_point", ["mates", 0, "source", "point", 0], {"special_float": "nan"}),
        ("inf_normal", ["mates", 1, "target", "normal", 2], {"special_float": "inf"}),
        ("negative_inf_offset", ["mates", 2, "offset"], {"special_float": "-inf"}),
        ("nan_tolerance", ["linear_tolerance"], {"special_float": "nan"}),
        ("bool_offset", ["mates", 0, "offset"], True),
        ("string_coordinate", ["mates", 0, "source", "point", 0], "0"),
        ("zero_source_normal", ["mates", 0, "source", "normal"], [0.0, 0.0, 0.0]),
        ("zero_target_normal", ["mates", 0, "target", "normal"], [0.0, 0.0, 0.0]),
        ("unsupported_unit", ["length_unit"], "ft"),
        ("unsupported_schema", ["schema"], "frontier-ifc-plane-probe/v999"),
        ("negative_linear_tolerance", ["linear_tolerance"], -1e-6),
        ("zero_angular_tolerance", ["angular_tolerance_rad"], 0.0),
        ("bool_tolerance", ["linear_tolerance"], True),
        ("wrong_point_length", ["mates", 0, "target", "point"], [0.0, 0.0]),
        ("non_list_mates", ["mates"], {}),
    ]
    for name, path, value in mutations:
        item = case("invalid_" + name, copy.deepcopy(base), "invalid")
        item["mutation"] = {"path": path, "value": value}
        cases.append(item)
    missing = copy.deepcopy(base)
    del missing["mates"][0]["source"]["point"]
    cases.append(case("invalid_missing_plane_point", missing, "invalid"))
    extra = copy.deepcopy(base)
    extra["mates"][0]["resize"] = 2.0
    cases.append(case("invalid_unsupported_mate_field", extra, "invalid"))
    return {"schema": CASE_SCHEMA, "seed": SEED,
            "scope": "Authored disclosed software cases from the frozen public plane-mate scope; not customer acceptance.",
            "authored_cabinet_dimensions_m": {"width": 0.6, "depth": 0.55, "height": 0.7},
            "public_requested_offsets_m": {"floor": 0.1, "neighbour": 0.002},
            "cases": cases}


def canonical(value):
    return (json.dumps(value, sort_keys=True, ensure_ascii=False, allow_nan=False, indent=2) + "\n").encode()


def sha(data):
    return hashlib.sha256(data).hexdigest()


def finite_numbers(value):
    if isinstance(value, dict):
        return all(finite_numbers(x) for x in value.values())
    if isinstance(value, (list, tuple)):
        return all(finite_numbers(x) for x in value)
    if isinstance(value, float):
        return math.isfinite(value)
    return True


def check_result(spec, expected, result):
    failures = []
    observations = {}
    if not isinstance(result, dict):
        return ["Result must be a dictionary."], observations
    if result.get("status") != expected["expected_status"]:
        failures.append("Status differs from frozen expectation.")
    if not finite_numbers(result):
        failures.append("Result contains non-finite diagnostics or transform values.")
    diagnostics = result.get("diagnostics")
    if not isinstance(diagnostics, dict):
        failures.append("Explicit numerical diagnostics are missing.")
    else:
        for key in ("source_normal_rank", "target_normal_rank", "translation_rank",
                    "rotation_unresolved_dof", "translation_unresolved_dof"):
            if not isinstance(diagnostics.get(key), (int, float)):
                failures.append("Missing numerical diagnostic: " + key)
    if result.get("status") != "solved":
        if result.get("transform_m") is not None:
            failures.append("Non-solved result exposes a usable placement transform.")
        return failures, observations
    transform = result.get("transform_m")
    if not (isinstance(transform, list) and len(transform) == 4 and
            all(isinstance(row, list) and len(row) == 4 for row in transform) and
            all(type(x) in (int, float) and math.isfinite(x) for row in transform for x in row)):
        return failures + ["Solved result lacks a finite 4x4 matrix."], observations
    rotation = [row[:3] for row in transform[:3]]
    translation = [row[3] for row in transform[:3]]
    gram = mm(transpose(rotation), rotation)
    orthogonality = max(abs(gram[i][j] - I3[i][j]) for i in range(3) for j in range(3))
    determinant = dot(rotation[0], cross(rotation[1], rotation[2]))
    if orthogonality > 1e-8 or abs(determinant - 1.0) > 1e-8:
        failures.append("Transform contains scaling, shear or reflection.")
    if max(abs(a - b) for a, b in zip(transform[3], (0.0, 0.0, 0.0, 1.0))) > 1e-12:
        failures.append("Invalid homogeneous matrix bottom row.")
    scale = 0.001 if spec["length_unit"] == "mm" else 1.0
    residuals = []
    for item in spec["mates"]:
        normal = unit(item["target"]["normal"])
        source_normal = mv(rotation, unit(item["source"]["normal"]))
        angular = angle(source_normal, [-x for x in normal])
        source_point = add(mv(rotation, [x * scale for x in item["source"]["point"]]), translation)
        target_point = [x * scale for x in item["target"]["point"]]
        linear = abs(dot(sub(source_point, target_point), normal) - item["offset"] * scale)
        residuals.append({"name": item["name"], "angular_rad": angular, "linear_m": linear})
        if angular > spec["angular_tolerance_rad"] + 1e-12:
            failures.append("Independent angular residual exceeds tolerance: " + item["name"])
        if linear > spec["linear_tolerance"] * scale + 1e-12:
            failures.append("Independent separation residual exceeds tolerance: " + item["name"])
    observations.update({"rotation_determinant": determinant, "orthogonality_error": orthogonality,
                         "max_angular_residual_rad": max(x["angular_rad"] for x in residuals),
                         "max_linear_residual_m": max(x["linear_m"] for x in residuals)})
    if "expected_transform_m" in expected:
        target = expected["expected_transform_m"]
        rotation_error = max(abs(transform[i][j] - target[i][j]) for i in range(3) for j in range(3))
        translation_error = max(abs(transform[i][3] - target[i][3]) for i in range(3))
        observations.update({"expected_rotation_max_abs_error": rotation_error,
                             "expected_translation_max_abs_error_m": translation_error})
        if rotation_error > 6e-6 or translation_error > 6e-6:
            failures.append("Transform differs from the independently known authored pose.")
    return failures, observations


def run_cases(payload, solver):
    rows = []
    for expected in payload["cases"]:
        spec = copy.deepcopy(expected["input"])
        if "mutation" in expected:
            mutation = expected["mutation"]
            parent = spec
            for key in mutation["path"][:-1]:
                parent = parent[key]
            value = mutation["value"]
            if isinstance(value, dict) and set(value) == {"special_float"}:
                value = float(value["special_float"])
            parent[mutation["path"][-1]] = value
        started = time.perf_counter()
        row = {"id": expected["id"], "expected_status": expected["expected_status"]}
        try:
            result = solver(spec)
            row["observed_status"] = result.get("status") if isinstance(result, dict) else "invalid_result"
            if expected["expected_status"] == "invalid":
                row["failures"] = ["Invalid specification was not rejected with ValueError."]
            else:
                row["failures"], row["independent_observations"] = check_result(spec, expected, result)
            if isinstance(result, dict):
                row["solver_diagnostics"] = result.get("diagnostics")
        except ValueError as error:
            row["observed_status"] = "ValueError"
            row["error"] = str(error)[:300]
            row["failures"] = [] if expected["expected_status"] == "invalid" else ["Valid frozen case was rejected."]
        except Exception as error:
            row["observed_status"] = type(error).__name__
            row["error"] = str(error)[:300]
            row["failures"] = ["Unexpected exception; invalid inputs must fail with ValueError."]
        row["passed"] = not row["failures"]
        row["wall_seconds"] = time.perf_counter() - started
        rows.append(row)
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--freeze", type=Path, help="Freeze cases without importing the candidate.")
    parser.add_argument("--cases", type=Path, default=DIRECTORY / "acceptance-cases.json")
    parser.add_argument("--solver", type=Path, default=DIRECTORY / "placement.py")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.freeze:
        data = canonical(generate_cases())
        if args.freeze.exists() and args.freeze.read_bytes() != data:
            raise SystemExit("Refusing to replace a different frozen fixture.")
        args.freeze.write_bytes(data)
        print(json.dumps({"case_count": len(generate_cases()["cases"]), "sha256": sha(data),
                          "path": str(args.freeze), "candidate_imported": False}))
        return
    raw = args.cases.read_bytes()
    payload = json.loads(raw)
    if payload.get("schema") != CASE_SCHEMA:
        raise SystemExit("Unsupported frozen-case schema.")
    solver_path = args.solver.resolve()
    solver_hash = sha(solver_path.read_bytes())
    module_spec = importlib.util.spec_from_file_location("independently_tested_placement", solver_path)
    module = importlib.util.module_from_spec(module_spec)
    sys.modules[module_spec.name] = module
    module_spec.loader.exec_module(module)
    wall, cpu = time.perf_counter(), time.process_time()
    rows = run_cases(payload, module.solve)
    result = {"schema": RESULT_SCHEMA, "case_sha256": sha(raw), "solver_sha256": solver_hash,
              "verifier_sha256": sha(Path(__file__).read_bytes()),
              "protocol_sha256": sha((DIRECTORY / "PROTOCOL.md").read_bytes()),
              "case_count": len(rows), "passed": sum(row["passed"] for row in rows),
              "failed": sum(not row["passed"] for row in rows),
              "wall_seconds": time.perf_counter() - wall, "cpu_seconds": time.process_time() - cpu,
              "scope": payload["scope"], "economic_qualification": "NOT_ESTABLISHED", "cases": rows}
    data = canonical(result)
    if args.output:
        if args.output.exists():
            raise SystemExit("Refusing to overwrite an existing execution record; use a fresh output path.")
        args.output.write_bytes(data)
    print(json.dumps({key: value for key, value in result.items() if key != "cases"}, indent=2))
    for row in rows:
        if not row["passed"]:
            print(json.dumps({key: row.get(key) for key in ("id", "observed_status", "failures", "error")}))
    raise SystemExit(0 if result["failed"] == 0 else 1)


if __name__ == "__main__":
    main()
