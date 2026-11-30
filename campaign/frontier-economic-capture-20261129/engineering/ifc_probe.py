# SPDX-License-Identifier: Apache-2.0
"""Execute the public cabinet plane-mate probe with native IFC geometry.

The fixtures are authored cuboids, not a customer's building. This deliberately
uses ordinary IfcOpenShell operations and records no revenue or flagship pass.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import resource
import time
import uuid
from pathlib import Path

import numpy as np
import ifcopenshell
import ifcopenshell.api.context
import ifcopenshell.api.geometry
import ifcopenshell.api.project
import ifcopenshell.api.root
import ifcopenshell.api.unit
import ifcopenshell.geom
import ifcopenshell.util.placement
import ifcopenshell.util.unit

from placement import solve


def cabinet_spec(unit="m"):
    scale = 1000.0 if unit == "mm" else 1.0
    mates = []
    for name, axis, offset in (("BACK", 1, 0.0), ("BOTTOM", 2, .1), ("LEFT", 0, .002)):
        normal = np.eye(3)[axis]
        mates.append({"name": name,
                      "source": {"point": [0., 0., 0.], "normal": (-normal).tolist()},
                      "target": {"point": [0., 0., 0.], "normal": normal.tolist()},
                      "offset": offset * scale})
    return {"schema": "frontier-ifc-plane-probe/v1", "length_unit": unit,
            "linear_tolerance": 1e-6 * scale, "angular_tolerance_rad": 1e-6,
            "mates": mates}


def pose(translation):
    matrix = np.eye(4)
    matrix[:3, 3] = translation
    return matrix


def make_model(unit):
    model = ifcopenshell.api.project.create_file(version="IFC4")
    ifcopenshell.api.root.create_entity(model, ifc_class="IfcProject", name="Public-spec authored probe")
    length = ifcopenshell.api.unit.add_si_unit(model, unit_type="LENGTHUNIT", prefix="MILLI" if unit == "mm" else None)
    ifcopenshell.api.unit.assign_unit(model, units=[length])
    context = ifcopenshell.api.context.add_context(model, context_type="Model")
    body = ifcopenshell.api.context.add_context(model, context_type="Model", context_identifier="Body", target_view="MODEL_VIEW", parent=context)

    def box(name, dimensions, translation):
        x, y, z = dimensions
        vertices = [(0., 0., 0.), (x, 0., 0.), (x, y, 0.), (0., y, 0.),
                    (0., 0., z), (x, 0., z), (x, y, z), (0., y, z)]
        faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
                 (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
        entity = ifcopenshell.api.root.create_entity(model, ifc_class="IfcBuildingElementProxy", name=name)
        entity.GlobalId = ifcopenshell.guid.compress(uuid.uuid5(uuid.NAMESPACE_URL, "frontier-ifc-probe/" + name).hex)
        representation = ifcopenshell.api.geometry.add_mesh_representation(model, context=body, vertices=[vertices], faces=[faces])
        ifcopenshell.api.geometry.assign_representation(model, product=entity, representation=representation)
        ifcopenshell.api.geometry.edit_object_placement(model, product=entity, matrix=pose(translation), is_si=True)
        return entity

    entities = {
        "cabinet": box("cabinet", (.6, .6, .8), (2., 2., 2.)),
        "neighbour": box("neighbour", (.6, .6, .8), (-.6, 0., .1)),
        "wall": box("wall", (2., .2, 2.), (-1., -.2, 0.)),
        "floor": box("floor", (2., 2., .1), (-1., -.5, -.1)),
    }
    return model, entities, box


def vertices_of(entity, world=False):
    settings = ifcopenshell.geom.settings()
    settings.set(settings.USE_WORLD_COORDS, world)
    shape = ifcopenshell.geom.create_shape(settings, entity)
    vertices = np.asarray(shape.geometry.verts).reshape(-1, 3)
    return np.asarray(sorted(map(tuple, vertices)))


def geometry_digest(entity):
    settings = ifcopenshell.geom.settings()
    settings.set(settings.USE_WORLD_COORDS, False)
    shape = ifcopenshell.geom.create_shape(settings, entity)
    values = np.asarray(shape.geometry.verts, dtype="<f8")
    faces = np.asarray(shape.geometry.faces, dtype="<i8")
    representation = "\n".join(sorted(str(item) for item in entity.file.traverse(entity.Representation)))
    return {"local_vertices_sha256": hashlib.sha256(values.tobytes()).hexdigest(),
            "local_triangle_indices_sha256": hashlib.sha256(faces.tobytes()).hexdigest(),
            "ifc_representation_sha256": hashlib.sha256(representation.encode()).hexdigest()}


def clashes(model, target, others):
    settings = ifcopenshell.geom.settings()
    tree = ifcopenshell.geom.tree(backend="opencascade.trianglebvh")
    iterator = ifcopenshell.geom.iterator(settings, model, 1)
    if not iterator.initialize():
        raise RuntimeError("IFC geometry iterator produced no shapes")
    while True:
        tree.add_element(iterator.get())
        if not iterator.next():
            break
    hits = tree.clash_intersection_many([target], others, tolerance=1e-7, check_all=True)
    return [{"a": h.a.get_argument(0), "b": h.b.get_argument(0)} for h in hits]


def run_one(output, unit):
    model, entities, box = make_model(unit)
    target = entities["cabinet"]
    ids = {k: v.GlobalId for k, v in entities.items()}
    before = {k: geometry_digest(v) for k, v in entities.items()}
    spec = cabinet_spec(unit)
    result = solve(spec)
    assert result["status"] == "solved", result
    matrix = np.asarray(result["transform_m"], dtype=float)
    ifcopenshell.api.geometry.edit_object_placement(model, product=target, matrix=matrix, is_si=True)
    path = output / ("cabinet-" + unit + ".ifc")
    model.write(str(path))
    reopened = ifcopenshell.open(str(path))
    loaded = {k: reopened.by_guid(guid) for k, guid in ids.items()}
    scale = ifcopenshell.util.unit.calculate_unit_scale(reopened)
    actual = ifcopenshell.util.placement.get_local_placement(loaded["cabinet"].ObjectPlacement)
    actual[:3, 3] *= scale
    shape = vertices_of(loaded["cabinet"], world=True)
    lower, upper = shape.min(axis=0), shape.max(axis=0)
    neighbour = vertices_of(loaded["neighbour"], world=True)
    floor = vertices_of(loaded["floor"], world=True)
    wall = vertices_of(loaded["wall"], world=True)
    measured = {"floor_offset_m": float(lower[2] - floor[:, 2].max()),
                "neighbour_gap_m": float(lower[0] - neighbour[:, 0].max()),
                "wall_gap_m": float(lower[1] - wall[:, 1].max())}
    unchanged = all(geometry_digest(loaded[k]) == digest for k, digest in before.items())
    identity = all(loaded[k].GlobalId == ids[k] for k in ids)
    before_clash_placement = ifcopenshell.util.placement.get_local_placement(target.ObjectPlacement).copy()
    before_clash_geometry = geometry_digest(target)
    no_clashes = clashes(reopened, loaded["cabinet"], [loaded[k] for k in ("neighbour", "wall", "floor")])
    # A partially intersecting obstacle cannot be repaired by changing the mates.
    obstacle = box("interfering-obstacle", (.2, .2, .2), (.55, .2, .3))
    interference = clashes(model, target, [obstacle])
    after_clash_placement = ifcopenshell.util.placement.get_local_placement(target.ObjectPlacement)
    checks = {
        "unique_solved_pose": result["status"] == "solved",
        "reopened_transform": bool(np.allclose(actual, matrix, atol=1e-9, rtol=0)),
        "floor_offset_100mm": bool(abs(measured["floor_offset_m"] - .1) <= 1e-6),
        "neighbour_gap_2mm": bool(abs(measured["neighbour_gap_m"] - .002) <= 1e-6),
        "rear_against_wall": bool(abs(measured["wall_gap_m"]) <= 1e-6),
        "dimensions_preserved": bool(np.allclose(upper - lower, [.6, .6, .8], atol=1e-9, rtol=0)),
        "local_geometry_and_representation_preserved": unchanged,
        "global_ids_preserved": identity,
        "declared_model_units": bool(abs(scale - (.001 if unit == "mm" else 1.0)) < 1e-12),
        "no_unintended_intersections": not no_clashes,
        "interfering_obstacle_detected": len(interference) > 0,
        "collision_did_not_change_placement_or_geometry": bool(np.array_equal(before_clash_placement, after_clash_placement)) and geometry_digest(target) == before_clash_geometry,
    }
    return {"unit": unit, "authored_fixture": True, "checks": checks,
            "measured": measured, "transform_m": actual.tolist(),
            "geometry_sha256": before, "global_ids": ids,
            "intersections": no_clashes, "deliberate_obstacle_intersections": interference,
            "file": path.name, "file_sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "file_bytes": path.stat().st_size}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=False)
    wall = time.perf_counter()
    cpu = time.process_time()
    cases = [run_one(args.output, unit) for unit in ("m", "mm")]
    result = {"schema": "frontier-ifc-probe-result/v1", "cases": cases,
              "ifcopenshell_version": ifcopenshell.version, "numpy_version": np.__version__,
              "wall_seconds": time.perf_counter() - wall,
              "process_cpu_seconds": time.process_time() - cpu,
              "max_rss_kib": resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,
              "passed": all(all(c["checks"].values()) for c in cases),
              "economic_value": None, "customer_acceptance": None,
              "flagship": "NOT_EARNED", "official_ple_run": False,
              "released_harness_execution": False}
    (args.output / "ifc-result.json").write_text(json.dumps(result, indent=2) + "\n")
    print(json.dumps(result, indent=2))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
