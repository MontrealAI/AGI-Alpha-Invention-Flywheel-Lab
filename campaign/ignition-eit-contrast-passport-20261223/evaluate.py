"""Finite registered EIT contrast-presence consequence test."""
from __future__ import annotations

from pathlib import Path
import hashlib
import json
import time

import numpy as np
from PIL import Image
from scipy.io import loadmat
from scipy.optimize import nnls

HERE = Path(__file__).resolve().parent
CACHE = HERE / ".cache"
LABELS = {1: "both", 2: "both", 3: "conductive_only", 4: "resistive_only"}


def vector(path: Path, key: str) -> np.ndarray:
    return np.asarray(loadmat(path)[key], dtype=float).reshape(-1)


def action_from_ratio(ratio: float, threshold: float) -> str:
    if ratio <= threshold:
        return "resistive_only"
    if ratio >= 1.0 - threshold:
        return "conductive_only"
    return "both"


def fit_primary(y: np.ndarray, conductive: np.ndarray, resistive: np.ndarray):
    basis = np.column_stack((conductive, resistive))
    coefficients, _ = nnls(basis, y)
    total = float(coefficients.sum())
    ratio = float(coefficients[0] / total) if total > 0 else 0.5
    residual = float(np.linalg.norm(y - basis @ coefficients) / max(np.linalg.norm(y), 1e-15))
    return coefficients, ratio, residual


def nearest(train_x, train_y, x):
    scores = [float(np.dot(row, x) / max(np.linalg.norm(row) * np.linalg.norm(x), 1e-15)) for row in train_x]
    index = int(np.argmax(scores))
    return train_y[index], scores[index]


def specialist_action(path: Path) -> str:
    rgba = np.asarray(Image.open(path).convert("RGBA"))
    colours = set(map(tuple, rgba.reshape(-1, 4).tolist()))
    has_resistive = (32, 144, 140, 255) in colours
    has_conductive = (253, 231, 36, 255) in colours
    if has_resistive and has_conductive:
        return "both"
    if has_conductive:
        return "conductive_only"
    if has_resistive:
        return "resistive_only"
    return "refuse"


def main():
    begun = time.perf_counter()
    registration_raw = (HERE / "REGISTRATION.json").read_bytes()
    registration = json.loads(registration_raw)
    manifest = json.loads((HERE / "SOURCE_MANIFEST.json").read_text())

    # Verify every source before using any outcome.
    source_rows = []
    for item in manifest["files"]:
        path = CACHE / item["local"]
        raw = path.read_bytes()
        actual = hashlib.sha256(raw).hexdigest()
        if actual != item["sha256"]:
            raise ValueError("SOURCE_IDENTITY_MISMATCH:" + item["local"])
        source_rows.append({"local": item["local"], "bytes": len(raw), "sha256": actual,
                            "repository": item["repository"], "commit": item["commit"], "path": item["path"]})

    # Confirm the registered class-presence truth without using geometry.
    truth = {}
    for phantom in range(1, 5):
        image = np.asarray(loadmat(CACHE / f"truth{phantom}.mat")["truth"])
        values = set(np.unique(image).astype(int).tolist())
        observed = ("both" if {1, 2}.issubset(values) else
                    "conductive_only" if 2 in values else
                    "resistive_only" if 1 in values else "none")
        if observed != LABELS[phantom]:
            raise ValueError(f"GROUND_TRUTH_CLASS_MISMATCH:{phantom}:{observed}")
        truth[phantom] = {"values": sorted(values), "action": observed}

    samples = {}
    for level in range(1, 8):
        ref = vector(CACHE / "ref.mat", "Uelref")
        for phantom in range(1, 5):
            u = vector(CACHE / f"level_{level}_data{phantom}.mat", "Uel")
            samples[level, phantom] = u - ref

    common = np.ones_like(next(iter(samples.values())), dtype=bool)
    for value in samples.values():
        common &= np.isfinite(value)
    if int(common.sum()) < registration["minimum_common_measurements"]:
        raise ValueError("INSUFFICIENT_COMMON_MEASUREMENTS")

    def normalized(level, phantom):
        row = samples[level, phantom][common]
        return row / max(float(np.linalg.norm(row)), 1e-15)

    train = [(level, phantom, normalized(level, phantom), LABELS[phantom])
             for level in registration["calibration_levels"] for phantom in range(1, 5)]
    test = [(level, phantom, normalized(level, phantom), LABELS[phantom])
            for level in registration["holdout_levels"] for phantom in range(1, 5)]

    # Mission construction: two pure-contrast fingerprints, fitted non-negatively.
    conductive = np.mean([normalized(level, 3) for level in registration["calibration_levels"]], axis=0)
    resistive = np.mean([normalized(level, 4) for level in registration["calibration_levels"]], axis=0)
    conductive /= np.linalg.norm(conductive)
    resistive /= np.linalg.norm(resistive)

    calibration = []
    for level, phantom, row, expected in train:
        coefficients, ratio, residual = fit_primary(row, conductive, resistive)
        calibration.append({"level": level, "phantom": phantom, "expected": expected,
                            "coefficients": coefficients.tolist(), "ratio": ratio, "residual": residual})

    candidates = []
    for threshold in np.arange(0.05, 0.451, 0.01):
        correct = sum(action_from_ratio(row["ratio"], float(threshold)) == row["expected"] for row in calibration)
        candidates.append((correct, -abs(float(threshold) - 0.25), float(threshold)))
    _, _, presence_threshold = max(candidates)
    residual_limit = max(row["residual"] for row in calibration) * registration["residual_multiplier"]

    # Conventional ridge control on exactly the same common physical measurements.
    train_x = np.vstack([row[2] for row in train])
    actions = registration["actions"]
    y = np.zeros((len(train), len(actions)))
    for index, (_, _, _, label) in enumerate(train):
        y[index, actions.index(label)] = 1.0
    kernel = train_x @ train_x.T
    alpha = np.linalg.solve(kernel + registration["ridge_lambda"] * np.eye(len(train)), y)

    outcomes = []
    for level, phantom, row, expected in test:
        coefficients, ratio, residual = fit_primary(row, conductive, resistive)
        proposed = action_from_ratio(ratio, presence_threshold)
        issued = proposed if residual <= residual_limit else "refuse"
        nearest_label, nearest_score = nearest(train_x, [x[3] for x in train], row)
        ridge_scores = row @ train_x.T @ alpha
        ridge_label = actions[int(np.argmax(ridge_scores))]
        specialist = specialist_action(CACHE / f"specialist_{level}{phantom}.png")
        outcomes.append({
            "level": level, "phantom": phantom, "expected": expected,
            "primary": {"action": issued, "proposed": proposed, "correct": issued == expected,
                        "refused": issued == "refuse", "coefficients": coefficients.tolist(),
                        "conductive_ratio": ratio, "normalized_residual": residual},
            "nearest_neighbour": {"action": nearest_label, "correct": nearest_label == expected,
                                  "cosine": nearest_score},
            "ridge": {"action": ridge_label, "correct": ridge_label == expected,
                      "scores": ridge_scores.tolist()},
            "released_specialist": {"action": specialist, "correct": specialist == expected},
            "always_both": {"action": "both", "correct": expected == "both"},
        })

    issued = [row for row in outcomes if not row["primary"]["refused"]]
    wrong = [row for row in issued if not row["primary"]["correct"]]
    primary_pass = (len(issued) >= registration["minimum_primary_coverage"] and not wrong)
    comparator = {
        name: sum(row[name]["correct"] for row in outcomes)
        for name in ("nearest_neighbour", "ridge", "released_specialist", "always_both")
    }
    strongest = max(comparator.items(), key=lambda item: (item[1], item[0]))
    strict_flagship = (primary_pass and strongest[1] < len(outcomes)\n                       and registration["allow_flagship_admission"])

    result = {
        "schema": "frontier/eit-contrast-passport-result/v1",
        "registration_sha256": hashlib.sha256(registration_raw).hexdigest(),
        "source_identities": source_rows,
        "truth_presence": truth,
        "common_measurements": int(common.sum()),
        "calibration": {"presence_threshold": presence_threshold, "residual_limit": residual_limit,
                        "rows": calibration},
        "outcomes": outcomes,
        "primary": {"verdict": "PASS" if primary_pass else "FAIL", "issued": len(issued),
                    "refused": len(outcomes) - len(issued), "wrong_issued": len(wrong),
                    "correct_issued": sum(row["primary"]["correct"] for row in issued)},
        "comparators": {**comparator, "denominator": len(outcomes), "strongest": strongest[0]},
        "flagship": {"verdict": "ADMIT" if strict_flagship else "WITHHOLD",
                     "reason": ("newly attainable registered consequence" if strict_flagship else
                                "the registered tank replay cannot establish a new information channel or unseen-beneficiary result; strong alternatives and any primary failure remain controlling")},
        "costs": {"input_bytes": sum(row["bytes"] for row in source_rows),
                  "wall_seconds": time.perf_counter() - begun,
                  "included_compute_billing": "not separately billed in this execution",
                  "complete_costs": "unknown: acquisition apparatus, calibration, specialist review, integration, false-action consequences, regulation, maintenance and lifecycle"},
        "limits": "Physical tank class-presence replay only; same four phantoms recur across levels. Not unseen-patient validation, reconstruction geometry, clinical diagnosis, or proof of a new information channel.",
    }
    (HERE / "RESULT.json").write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps({"primary": result["primary"], "comparators": result["comparators"],
                      "flagship": result["flagship"], "wall_seconds": result["costs"]["wall_seconds"]}))


if __name__ == "__main__":
    main()
