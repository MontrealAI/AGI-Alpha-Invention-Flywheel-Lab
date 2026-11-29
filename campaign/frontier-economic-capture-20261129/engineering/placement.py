"""Conventional, limited oriented-plane placement; no invention claim.

An oriented mate maps the source normal to the negative target normal, and
requires ``target.normal @ (R @ source.point + t - target.point) == offset``.
Input lengths are m or mm; output translations are always metres.  This module
does not extract IFC features, resize geometry, test collisions, or certify a
professional engineering deliverable.  It uses ordinary proper orthogonal
registration followed by a linear least-squares solve.
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from typing import Any

import numpy as np


SCHEMA = "frontier-ifc-plane-probe/v1"
_TOP_KEYS = {
    "schema", "length_unit", "linear_tolerance", "angular_tolerance_rad", "mates"
}


def _keys(value: Any, expected: set[str], where: str) -> dict:
    if not isinstance(value, dict) or set(value) != expected:
        raise ValueError(f"{where}: expected exactly {sorted(expected)}")
    return value


def _number(value: Any, where: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{where}: expected a finite JSON number")
    try:
        answer = float(value)
    except (OverflowError, ValueError) as exc:
        raise ValueError(f"{where}: unsupported numerical range") from exc
    if not math.isfinite(answer):
        raise ValueError(f"{where}: expected a finite JSON number")
    return answer


def _vector(value: Any, where: str) -> np.ndarray:
    if not isinstance(value, list) or len(value) != 3:
        raise ValueError(f"{where}: expected three numbers")
    return np.array([_number(x, where) for x in value], dtype=float)


def _plane(value: Any, scale: float, where: str) -> tuple[np.ndarray, np.ndarray]:
    _keys(value, {"point", "normal"}, where)
    point = _vector(value["point"], where + ".point") * scale
    normal = _vector(value["normal"], where + ".normal")
    # Scaling first avoids overflow/underflow when normalizing a finite vector.
    largest = float(np.max(np.abs(normal)))
    if largest == 0:
        raise ValueError(f"{where}.normal: zero normal")
    normal = normal / largest
    normal = normal / np.linalg.norm(normal)
    if not np.all(np.isfinite(point)):
        raise ValueError(f"{where}.point: unsupported numerical range")
    return point, normal


def _rank(matrix: np.ndarray, relative_cutoff: float) -> tuple[int, list[float]]:
    singular = np.linalg.svd(matrix, compute_uv=False)
    if not len(singular) or singular[0] == 0:
        return 0, singular.tolist()
    return int(np.count_nonzero(singular > singular[0] * relative_cutoff)), singular.tolist()


def solve(spec: dict) -> dict:
    """Return a unique admitted rigid pose, or an explicit non-applicable result.

    Invalid/unsupported input raises ValueError. ``conflict`` means the computed
    conventional candidate violates a declared constraint tolerance; this is a
    fail-closed numerical decision, not a general minimax infeasibility proof.
    Directions below the angular-tolerance relative rank cutoff are treated as
    unidentifiable. No matrix is returned for conflict or underconstraint.
    """
    _keys(spec, _TOP_KEYS, "spec")
    if spec["schema"] != SCHEMA:
        raise ValueError("unsupported schema")
    unit = spec["length_unit"]
    if not isinstance(unit, str) or unit not in {"m", "mm"}:
        raise ValueError("length_unit must be m or mm")
    scale = 1.0 if unit == "m" else 0.001
    linear_tol = _number(spec["linear_tolerance"], "linear_tolerance") * scale
    angular_tol = _number(spec["angular_tolerance_rad"], "angular_tolerance_rad")
    if linear_tol <= 0 or not math.isfinite(linear_tol):
        raise ValueError("linear_tolerance must remain positive and finite in SI")
    if not 0 < angular_tol <= math.pi:
        raise ValueError("angular_tolerance_rad must be in (0, pi]")
    mates = spec["mates"]
    if not isinstance(mates, list):
        raise ValueError("mates must be a list")
    source_points, source_normals, target_points, target_normals, offsets, names = [], [], [], [], [], []
    for i, mate in enumerate(mates):
        _keys(mate, {"name", "source", "target", "offset"}, f"mates[{i}]")
        name = mate["name"]
        if not isinstance(name, str) or not name.strip() or name in names:
            raise ValueError("mate names must be unique nonempty strings")
        source_point, source_normal = _plane(mate["source"], scale, f"mates[{i}].source")
        target_point, target_normal = _plane(mate["target"], scale, f"mates[{i}].target")
        offset = _number(mate["offset"], f"mates[{i}].offset") * scale
        names.append(name)
        source_points.append(source_point)
        source_normals.append(source_normal)
        target_points.append(target_point)
        target_normals.append(target_normal)
        offsets.append(offset)
    cutoff = max(angular_tol, 64 * np.finfo(float).eps)
    diagnostics: dict[str, Any] = {
        "method": "proper orthogonal registration and ordinary linear least squares",
        "constraint_count": len(mates),
        "input_length_unit": unit,
        "linear_tolerance_m": linear_tol,
        "angular_tolerance_rad": angular_tol,
        "rank_relative_cutoff": cutoff,
        "rank_policy": "singular value > largest singular value * relative cutoff",
    }
    if not mates:
        diagnostics.update({
            "source_normal_rank": 0, "target_normal_rank": 0, "translation_rank": 0,
            "rotation_unresolved_dof": 3, "translation_unresolved_dof": 3,
            "source_normal_singular_values": [], "target_normal_singular_values": [],
            "max_angular_residual_rad": 0.0, "max_linear_residual_m": 0.0,
            "per_mate": [], "reason": "no_constraints",
        })
        return {"status": "underconstrained", "diagnostics": diagnostics}

    points = np.asarray(source_points)
    source = np.asarray(source_normals)
    targets = np.asarray(target_points)
    target = np.asarray(target_normals)
    source_rank, source_sv = _rank(source, cutoff)
    target_rank, target_sv = _rank(target, cutoff)
    u, _, vt = np.linalg.svd((-target).T @ source)
    parity = float(np.linalg.det(u @ vt))
    correction = np.eye(3)
    correction[2, 2] = 1.0 if parity >= 0 else -1.0
    rotation = u @ correction @ vt
    rotation_rank = min(source_rank, target_rank)
    diagnostics.update({
        "source_normal_rank": source_rank,
        "target_normal_rank": target_rank,
        "source_normal_singular_values": source_sv,
        "target_normal_singular_values": target_sv,
        "rotation_unresolved_dof": 3 if rotation_rank == 0 else (1 if rotation_rank == 1 else 0),
        "unconstrained_registration_determinant": parity,
        "proper_rotation_determinant": float(np.linalg.det(rotation)),
    })
    try:
        with np.errstate(over="raise", invalid="raise", divide="raise"):
            rotated_points = points @ rotation.T
            rhs = np.asarray(offsets) + np.einsum("ij,ij->i", target, targets - rotated_points)
            # Explicit truncation shares the disclosed near-degeneracy policy.
            tu, ts, tvt = np.linalg.svd(target, full_matrices=False)
            selected = ts > ts[0] * cutoff
            translation = tvt[selected].T @ ((tu[:, selected].T @ rhs) / ts[selected])
            distances = np.einsum("ij,ij->i", target, rotated_points + translation - targets)
            linear_residuals = np.abs(distances - np.asarray(offsets))
            mapped_normals = source @ rotation.T
            cross_norm = np.linalg.norm(np.cross(mapped_normals, -target), axis=1)
            dot = np.einsum("ij,ij->i", mapped_normals, -target)
            angular_residuals = np.arctan2(cross_norm, dot)
    except (FloatingPointError, np.linalg.LinAlgError) as exc:
        raise ValueError("unsupported numerical range for placement computation") from exc
    if not all(np.all(np.isfinite(x)) for x in (translation, distances, linear_residuals, angular_residuals)):
        raise ValueError("non-finite placement computation")
    diagnostics.update({
        "translation_rank": int(np.count_nonzero(selected)),
        "translation_unresolved_dof": 3 - int(np.count_nonzero(selected)),
        "max_angular_residual_rad": float(np.max(angular_residuals)),
        "max_linear_residual_m": float(np.max(linear_residuals)),
        "per_mate": [
            {"name": name, "signed_separation_m": float(distance),
             "linear_residual_m": float(linear), "angular_residual_rad": float(angular)}
            for name, distance, linear, angular in zip(names, distances, linear_residuals, angular_residuals)
        ],
    })
    if diagnostics["max_angular_residual_rad"] > angular_tol or diagnostics["max_linear_residual_m"] > linear_tol:
        diagnostics["reason"] = "constraint_residual_exceeds_tolerance"
        return {"status": "conflict", "diagnostics": diagnostics}
    if diagnostics["rotation_unresolved_dof"] or diagnostics["translation_unresolved_dof"]:
        diagnostics["reason"] = "constraints_do_not_identify_unique_pose_at_declared_tolerance"
        return {"status": "underconstrained", "diagnostics": diagnostics}
    transform = np.eye(4)
    transform[:3, :3] = rotation
    transform[:3, 3] = translation
    diagnostics["reason"] = "unique_candidate_satisfies_scoped_mates"
    return {"status": "solved", "transform_m": transform.tolist(), "diagnostics": diagnostics}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    args = parser.parse_args()
    print(json.dumps(solve(json.loads(args.input.read_text())), indent=2, allow_nan=False))
