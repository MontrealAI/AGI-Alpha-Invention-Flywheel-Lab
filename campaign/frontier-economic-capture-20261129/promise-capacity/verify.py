"""Independently check the shop witnesses and run the complete finite control."""
import argparse
import hashlib
from itertools import permutations
import json
from math import isclose
from pathlib import Path


ROOT = Path(__file__).resolve().parent
EPSILON = 1e-8


def digest(data):
    return hashlib.sha256(data).hexdigest()


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()


def assert_close(actual, expected):
    assert isclose(actual, expected, rel_tol=0, abs_tol=EPSILON), (actual, expected)


def geometry(spec):
    width, height, depth, thickness = (spec[name] for name in ("width", "height", "depth", "thickness"))
    dims = {
        "front": (width, height), "back": (width, height),
        "left": (depth - 2 * thickness, height), "right": (depth - 2 * thickness, height),
        "bottom": (width - 2 * thickness, depth - 2 * thickness),
        "top": (width - 2 * thickness, depth - 2 * thickness),
    }
    area = sum(w * h / 1e6 for w, h in dims.values())
    length = sum(2 * (w + h) for w, h in dims.values())
    return dims, area, length


class Shop:
    def __init__(self, protocol):
        self.protocol = protocol
        self.capacity = protocol["capacity"]
        self.day = self.capacity["workdayMinutes"]
        self.windows = {
            "cutting": self.capacity["cuttingMinutesPerDay"],
            "assembly": self.capacity["assemblyMinutesPerDay"],
        }
        self.committed = protocol["committed"]
        spec = protocol["recipeSpec"]
        self.dims, self.area, self.length = geometry(spec)
        self.material = self.area * (1 + spec["wastePercent"] / 100)
        self.cut = self.length / spec["cutSpeedMmPerMinute"]
        self.setup = spec["setupMinutesPerBatch"]
        self.assembly = spec["assemblyMinutesPerUnit"]

    def check_recipe(self, recipe):
        for field, value in self.protocol["recipeSpec"].items():
            assert recipe["spec"][field] == value
        panels = recipe["panels"]
        assert len(panels) == len(self.dims)
        assert {p["id"]: (p["widthMm"], p["heightMm"]) for p in panels} == self.dims
        assert all(p["thicknessMm"] == recipe["spec"]["thickness"] for p in panels)
        assert_close(recipe["material"]["netAreaM2PerUnit"], self.area)
        assert_close(recipe["material"]["plannedAreaM2PerUnit"], self.material)
        for field, value in {
            "cutLengthMmPerUnit": self.length,
            "cuttingMinutesPerUnit": self.cut,
            "setupMinutesPerBatch": self.setup,
            "assemblyMinutesPerUnit": self.assembly,
        }.items():
            assert_close(recipe["operations"][field], value)
        recipe_body = {key: value for key, value in recipe.items() if key not in ("id", "sha256")}
        assert digest(canonical(recipe_body)) == recipe["sha256"]
        assert recipe["id"] == "enclosure-" + recipe["sha256"][:16]

    def check_work(self, rows, segments, recipe_id, combined):
        orders = {o["id"]: o for o in rows}
        assert len(orders) == len(rows)
        assert sum(o["quantity"] * self.material for o in rows) <= self.capacity["materialAvailableM2"] + EPSILON
        by_resource = {resource: [] for resource in self.windows}
        by_operation = {}
        for segment in segments:
            order_id, resource, stage = (segment[key] for key in ("orderId", "resource", "stage"))
            order = orders[order_id]
            assert segment["recipeId"] == recipe_id
            day, start, end = (segment[key] for key in ("day", "startMinute", "endMinute"))
            assert 1 <= day <= min(order["dueDay"], self.capacity["horizonDays"])
            assert 0 <= start < end <= self.windows[resource] + EPSILON
            assert_close(segment["minutes"], end - start)
            start += (day - 1) * self.day
            end += (day - 1) * self.day
            by_resource[resource].append((start, end))
            by_operation.setdefault((order_id, resource, stage), []).append((start, end, day))
        for timeline in by_resource.values():
            sequence = sorted(timeline)
            for (_, end), (start, _) in zip(sequence, sequence[1:]):
                assert end <= start + EPSILON
        expected = set()
        for order_id, order in orders.items():
            if order_id in combined:
                steps = [("cutting", "setup-and-cutting", self.setup + order["quantity"] * self.cut)]
            else:
                steps = [("cutting", "setup", self.setup), ("cutting", "cutting", order["quantity"] * self.cut)]
            steps.append(("assembly", "assembly", order["quantity"] * self.assembly))
            ready = 0
            for resource, stage, duration in steps:
                key = (order_id, resource, stage)
                expected.add(key)
                work = sorted(by_operation[key])
                assert work[0][0] >= ready - EPSILON
                if stage == "cutting":
                    day, minute = divmod(ready, self.day)
                    ready = (day + 1) * self.day if self.windows[resource] - minute <= EPSILON else ready
                    assert_close(work[0][0], ready)
                assert_close(sum(end - start for start, end, _ in work), duration)
                for (_, end, day), (start, _, next_day) in zip(work, work[1:]):
                    assert next_day == day + 1
                    assert_close(end, (day - 1) * self.day + self.windows[resource])
                    assert_close(start, day * self.day)
                ready = work[-1][1]
        assert expected == set(by_operation)

    def finish(self, ready, duration, resource):
        close = self.windows[resource]
        while duration > EPSILON:
            day, minute = divmod(ready, self.day)
            room = close - minute
            if room <= EPSILON:
                ready = (day + 1) * self.day
                continue
            used = min(room, duration)
            ready += used
            duration -= used
        return ready

    def exact_control(self, rows):
        """Earliest starts dominate for any fixed pair of machine orders."""
        required = sum(o["quantity"] * self.material for o in rows)
        if required > self.capacity["materialAvailableM2"] + EPSILON:
            return {"feasible": False, "reason": "insufficient-material", "orderPairsTested": 0}
        tested = 0
        orderings = list(permutations(rows))
        for cut_order in orderings:
            cut_ready = {}
            ready = 0
            for order in cut_order:
                ready = self.finish(ready, self.setup + order["quantity"] * self.cut, "cutting")
                cut_ready[order["id"]] = ready
            for assembly_order in orderings:
                tested += 1
                completed = {}
                ready = 0
                for order in assembly_order:
                    ready = self.finish(max(ready, cut_ready[order["id"]]),
                                        order["quantity"] * self.assembly, "assembly")
                    if ready > (order["dueDay"] - 1) * self.day + self.windows["assembly"] + EPSILON:
                        break
                    completed[order["id"]] = {"cutReadyMinute": cut_ready[order["id"]], "completionMinute": ready}
                if len(completed) == len(rows):
                    return {
                        "feasible": True, "orderPairsTested": tested,
                        "cutOrder": [o["id"] for o in cut_order],
                        "assemblyOrder": [o["id"] for o in assembly_order],
                        "completed": completed,
                    }
        return {"feasible": False, "reason": "due-day-infeasible", "orderPairsTested": tested}


def verify(path, prior_paths=()):
    protocol_bytes = (ROOT / "protocol.json").read_bytes()
    reservation_bytes = (ROOT / "release-protocol.json").read_bytes()
    protocol = json.loads(protocol_bytes)
    reservation = json.loads(reservation_bytes)
    evidence = json.loads(path.read_bytes())
    core_path = ROOT.parents[2] / "products/alpha-genesis-harness/app/asset-factory-core.js"
    assert (
        digest(core_path.read_bytes())
        == protocol["assetFactoryCoreSha256"]
        == evidence["source"]["coreSha256"]
    )
    assert evidence["source"]["commit"] == protocol["sourceCommit"]
    assert evidence["source"]["protocolSha256"] == digest(protocol_bytes) == reservation["parentProtocolSha256"]
    assert evidence["source"]["releaseProtocolSha256"] == digest(reservation_bytes)
    shop = Shop(protocol)
    registered_probes = protocol["probes"]
    expected_arms = ["earliest-due-day", "due-day-reservation"]
    assert len(prior_paths) <= 2
    coupled = len(prior_paths) == 2
    if prior_paths:
        prior_path = prior_paths[0]
        expected_schema = "frontier/promise-capacity-coupled-receipt-v1" if coupled else (
            "frontier/promise-capacity-follow-up-receipt-v1"
        )
        assert evidence["schema"] == expected_schema
        follow_up_bytes = (ROOT / ("coupled-protocol.json" if coupled else "follow-up-protocol.json")).read_bytes()
        follow_up = json.loads(follow_up_bytes)
        assert evidence["source"]["followUpProtocolSha256"] == digest(follow_up_bytes)
        previous = verify(prior_path, prior_paths[1:])
        assert previous["receiptSha256"] == follow_up["priorReceiptSha256"] == evidence["source"]["priorReceiptSha256"]
        if coupled:
            first_follow_up = json.loads((ROOT / "follow-up-protocol.json").read_bytes())
            registered_probes = [*registered_probes, *first_follow_up["freshProbes"]]
        registered_probes = [*registered_probes, *follow_up["freshProbes"]]
        expected_arms = ["coupled-capacity-reservation" if coupled else "retained-cutting-and-reserved-assembly"]
        predecessor = json.loads(prior_path.read_bytes())["arms"][0]["retained"]
        assert (
            predecessor["sha256"]
            == follow_up["priorVerifiedAssetSha256"]
            == previous["arms"][predecessor["body"]["mode"]]["assetSha256"]
        )
    else:
        assert evidence["schema"] == "frontier/promise-capacity-receipt-v1"
    probes = {probe["id"]: probe["offers"] for probe in registered_probes}
    controls = {name: shop.exact_control([*shop.committed, *offers]) for name, offers in probes.items()}
    control_edd = {probe["id"]: probe for probe in evidence["earliestDueDayControls"]}
    assert set(control_edd) == set(probes)
    assert [arm["mode"] for arm in evidence["arms"]] == expected_arms

    arms = {}
    for arm in evidence["arms"]:
        parent = arm["retained"]["body"]
        assert parent["mode"] == arm["mode"]
        assert parent["protocolSha256"] == digest(protocol_bytes)
        assert parent["capacity"] == shop.capacity
        assert parent["committed"] == shop.committed
        assert digest(canonical(parent)) == arm["retained"]["sha256"]
        shop.check_recipe(parent["recipe"])
        shop.check_work(parent["committed"], parent["segments"], parent["recipe"]["id"], combined=set())
        if arm["mode"] == "due-day-reservation":
            due_days = {order["id"]: order["dueDay"] for order in shop.committed}
            assert all(segment["day"] == due_days[segment["orderId"]] for segment in parent["segments"])
        if prior_paths:
            assert parent["predecessorSha256"] == predecessor["sha256"]
            assert parent["followUpProtocolSha256"] == digest(follow_up_bytes)
            assert parent["recipe"] == predecessor["body"]["recipe"]
            inherited_resource = "assembly" if coupled else "cutting"
            assert [s for s in parent["segments"] if s["resource"] == inherited_resource] == [
                s for s in predecessor["body"]["segments"] if s["resource"] == inherited_resource
            ]
            if coupled:
                first = shop.committed[0]["id"]
                assert [s for s in parent["segments"] if s["orderId"] == first] == [
                    s for s in predecessor["body"]["segments"] if s["orderId"] == first
                ]

        assert [p["id"] for p in arm["probes"]] == list(probes)
        decisions = {}
        for decision in arm["probes"]:
            name = decision["id"]
            offers = probes[name]
            rows = [*shop.committed, *offers]
            assert_close(decision["material"], sum(order["quantity"] * shop.material for order in rows))
            if decision["feasible"]:
                assert controls[name]["feasible"]
                shop.check_work(rows, [*parent["segments"], *decision["addedSegments"]], parent["recipe"]["id"],
                                combined={order["id"] for order in offers})
            decisions[name] = decision["feasible"]
        day_one_assembly = sum(
            s["minutes"] for s in parent["segments"] if s["resource"] == "assembly" and s["day"] == 1
        )
        arms[arm["mode"]] = {
            "assetSha256": arm["retained"]["sha256"],
            "firstDayAssemblyIdleMinutes": shop.windows["assembly"] - day_one_assembly,
            "makespanDays": max(s["day"] for s in parent["segments"]),
            "committedOrdersVerified": len(shop.committed),
            "protectedPlacement": decisions,
            "protectedPlacementDeniedAndFullReplanFeasible": [
                name for name, decision in decisions.items() if not decision and controls[name]["feasible"]
            ],
            "usableQuoteArrangement": (
                decisions["first-quote"] and decisions["second-quote"] and not controls["joint-exercise"]["feasible"]
                and decisions["later-delivery"]
            ),
        }
        if coupled:
            arms[arm["mode"]]["followUpAcceptance"] = (
                arms[arm["mode"]]["usableQuoteArrangement"]
                and decisions["fresh-distinct-staggered"]
                and not decisions["fresh-six-unit-same-day"]
                and not controls["fresh-six-unit-same-day"]["feasible"]
            )
        elif prior_paths:
            arms[arm["mode"]]["followUpAcceptance"] = (
                arms[arm["mode"]]["usableQuoteArrangement"]
                and decisions["fresh-later-delivery"]
                and not decisions["fresh-oversized-later-delivery"]
            )
    return {
        "schema": "frontier/promise-capacity-independent-verification-v1",
        "receiptSha256": digest(path.read_bytes()),
        "arms": arms,
        "completeConventionalControl": controls,
        "incumbentDueDayControl": control_edd,
        "comparison": "Operational feasibility only. Authored shop inputs. No commercial outcome or solver advantage.",
    }


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run this independent checker with assertions enabled.")
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("receipt", type=Path)
    parser.add_argument("--prior", action="append", type=Path, default=[],
                        help="Predecessor receipts, from most recent to oldest")
    args = parser.parse_args()
    result = verify(args.receipt, args.prior)
    print(json.dumps(result, indent=2))
