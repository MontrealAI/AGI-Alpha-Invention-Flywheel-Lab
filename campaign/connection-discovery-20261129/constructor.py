"""Applicant-side constructor: no network file or dispatch model is read here."""
from __future__ import annotations
import hashlib
import json
import math
from pathlib import Path


class VerifiedOffer(dict):
    """Detect mutation between digest verification and each use."""
    def __init__(self, value):
        super().__init__(value)
        self._identity = hashlib.sha256(json.dumps(self,sort_keys=True,separators=(',',':')).encode()).hexdigest()

    def check(self):
        current = hashlib.sha256(json.dumps(self,sort_keys=True,separators=(',',':')).encode()).hexdigest()
        if current != self._identity:
            raise ValueError('Offer changed after digest verification.')


def load_offer(path: str | Path, expected_sha256: str) -> dict:
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != expected_sha256:
        raise ValueError('Offer digest does not match the independently supplied release digest.')
    offer = json.loads(raw)
    if offer.get('schema') != 'frontier/capacity-offer/v1':
        raise ValueError('Unknown capacity offer schema.')
    if offer.get('physics') != 'linear-dc-fixed-snapshot':
        raise ValueError('Convex interpolation is qualified only for the declared linear DC model.')
    identifiers = [mode['id'] for mode in offer['modes']]
    if len(identifiers) != len(set(identifiers)):
        raise ValueError('Duplicate mode identifier.')
    for mode in offer['modes']:
        points = mode['vertices']
        if len(points) < 3:
            raise ValueError('A two-dimensional polygon is required.')
        vids = [p['id'] for p in points]
        if len(vids) != len(set(vids)):
            raise ValueError('Duplicate vertex identifier.')
        for point in points:
            if len(point['demand_mw']) != 2 or not all(
                type(x) in (int, float) and math.isfinite(x) and x >= -1e-7
                for x in point['demand_mw']
            ):
                raise ValueError('Invalid demand coordinate.')
    return VerifiedOffer(offer)


def _number(value: float, name: str) -> float:
    if type(value) not in (float, int) or not math.isfinite(value) or value < 0 or (value == 0 and math.copysign(1,value) < 0):
        raise ValueError(name + ' must be a finite nonnegative number.')
    return float(value)


def construct(offer: dict, target_mw: float, allowed_modes: list[str]) -> dict:
    """Minimum helper at an exact target using only polygon edge intersections.

    A linear objective at fixed x attains its minimum on the polygon boundary,
    so at most two adjacent vertex weights suffice. No optimizer, full network,
    external request or unissued extrapolation is available to this function.
    """
    if not isinstance(offer, VerifiedOffer):
        raise ValueError('Load and verify the offer before construction.')
    offer.check()
    target = _number(target_mw, 'Target')
    modes = {m['id']: m for m in offer['modes']}
    if not isinstance(allowed_modes,list) or not allowed_modes or any(type(m) is not str for m in allowed_modes) or len(set(allowed_modes)) != len(allowed_modes):
        raise ValueError('Select unique explicitly permitted modes.')
    if any(x not in modes for x in allowed_modes):
        raise ValueError('Unknown operating mode.')
    choices = []
    for mode_id in allowed_modes:
        mode = modes[mode_id]
        candidates = []
        points = mode['vertices']
        for index, a in enumerate(points):
            b = points[(index + 1) % len(points)]
            ax, ay = a['demand_mw']; bx, by = b['demand_mw']
            if not min(ax, bx) - 1e-8 <= target <= max(ax, bx) + 1e-8:
                continue
            if abs(bx - ax) < 1e-10:
                if abs(target - ax) > 1e-8:
                    continue
                chosen = a if ay <= by else b
                candidates.append((chosen['demand_mw'][1], [{'vertex': chosen['id'], 'weight': 1.0}]))
            else:
                weight_b = min(1., max(0., (target - ax) / (bx - ax)))
                helper = (1. - weight_b) * ay + weight_b * by
                candidates.append((helper, [
                    {'vertex': a['id'], 'weight': 1. - weight_b},
                    {'vertex': b['id'], 'weight': weight_b}
                ]))
        if candidates:
            helper, weights = min(candidates, key=lambda x: x[0])
            choices.append({'mode': mode_id, 'target_bus': mode['target_bus'],
                'target_mw': target, 'helper_bus': mode['helper_bus'],
                'helper_mw': max(0., helper), 'weights': weights})
    if not choices:
        return {'status': 'no-offered-construction', 'target_mw': target,
                'allowed_modes': allowed_modes}
    order = {m['id']: i for i, m in enumerate(offer['modes'])}
    # Round only for resolving numerical zeros, not the returned decision.
    best = min(choices, key=lambda x: (round(x['helper_mw'], 7), order[x['mode']]))
    return {'status': 'constructed-dc-research', **best,
            'alternatives': [{k: v for k, v in c.items() if k != 'weights'} for c in choices]}


def membership(offer: dict, mode_id: str, target_mw: float, helper_mw: float) -> bool:
    if not isinstance(offer,VerifiedOffer):
        raise ValueError('Load and verify the offer before membership checking.')
    offer.check()
    target = _number(target_mw, 'Target'); helper = _number(helper_mw, 'Helper')
    modes = {m['id']: m for m in offer['modes']}
    if mode_id not in modes:
        raise ValueError('Unknown operating mode.')
    points = modes[mode_id]['vertices']
    for i, a in enumerate(points):
        b = points[(i + 1) % len(points)]
        ax, ay = a['demand_mw']; bx, by = b['demand_mw']
        cross = (bx - ax) * (helper - ay) - (by - ay) * (target - ax)
        length = math.hypot(bx - ax, by - ay)
        if cross < -1e-7 * max(1., length):
            return False
    return True
