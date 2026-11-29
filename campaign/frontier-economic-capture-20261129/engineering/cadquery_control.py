"""Independent conventional CadQuery assembly solve for the public cabinet case.

This deliberately uses CadQuery's actual assembly constraint solver rather than
the accompanying placement implementation. Geometry is an authored 0.6 x 0.6 x
0.8 metre box. The 100 mm floor offset and 2 mm neighbour gap come from the public
request; the box dimensions are not a customer's engineering specification.
"""

from __future__ import annotations

import json
import time


def run() -> dict:
    start_wall, start_cpu = time.perf_counter(), time.process_time()
    import cadquery as cq
    import numpy as np

    import_wall = time.perf_counter() - start_wall
    build_wall, build_cpu = time.perf_counter(), time.process_time()
    frame = cq.Workplane("XY").box(1, 1, 1, centered=(False, False, False)).translate((-1, -1, -1))
    cabinet = cq.Workplane("XY").box(0.6, 0.6, 0.8, centered=(False, False, False))
    assembly = cq.Assembly(name="cabinet_control")
    assembly.add(frame, name="reference")
    assembly.add(cabinet, name="cabinet")
    assembly.constrain("reference", "Fixed")
    for source, target, offset in [
        ("<Y", ">Y", 0.0), ("<Z", ">Z", 0.1), ("<X", ">X", 0.002)
    ]:
        a = "cabinet@faces@" + source
        b = "reference@faces@" + target
        assembly.constrain(a, b, "Axis")
        assembly.constrain(a, b, "PointInPlane", offset)
    solve_wall, solve_cpu = time.perf_counter(), time.process_time()
    assembly.solve()
    solved_wall, solved_cpu = time.perf_counter(), time.process_time()
    trsf = assembly.objects["cabinet"].loc.wrapped.Transformation()
    transform = np.eye(4)
    for row in range(3):
        for col in range(4):
            transform[row, col] = trsf.Value(row + 1, col + 1)
    expected = np.eye(4)
    expected[:3, 3] = [0.002, 0.0, 0.1]
    max_error = float(np.max(np.abs(transform - expected)))
    return {
        "method": "CadQuery Assembly.solve with Axis and PointInPlane constraints",
        "cadquery_version": cq.__version__,
        "geometry_scope": "authored rectangular cabinet and reference faces; public request offsets only",
        "status": "solved" if max_error <= 1e-6 else "conflict",
        "transform_m": transform.tolist(),
        "max_matrix_error": max_error,
        "actual_solver_invocations": 1,
        "timing_scope": "local CPU process observation, excludes research/construction and is not complete economic cost",
        "import_wall_seconds": import_wall,
        "build_and_solve_wall_seconds": solved_wall - build_wall,
        "build_and_solve_cpu_seconds": solved_cpu - build_cpu,
        "solver_wall_seconds": solved_wall - solve_wall,
        "solver_cpu_seconds": solved_cpu - solve_cpu,
        "whole_call_wall_seconds": time.perf_counter() - start_wall,
        "whole_call_cpu_seconds": time.process_time() - start_cpu,
    }


if __name__ == "__main__":
    result = run()
    print(json.dumps(result, indent=2, allow_nan=False))
    raise SystemExit(0 if result["status"] == "solved" else 1)
