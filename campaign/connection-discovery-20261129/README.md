# From a rejected connection to a constructible alternative

**A new applicant request can be solved from a 6,169-byte released offer, without
giving the applicant the full research network model.** The result is a concrete
operating-mode choice, companion requirement and a dispatch reconstruction that
an independent checker can replay. This is an enabling research capability for
FRONTIER Ω: a reusable instrument that constructs new options after its original
discovery, rather than only displaying a fixed result.

It applies established feasible-operating-region projection to the new
[capacity/topology investigation](../capacity-topology-20261129/README.md).
It does not claim a new convex-projection algorithm or information-theoretic
privacy. All source data in this reproduction are public.

## What the instrument constructed

The requested outcome is an additional target load in one source-bound linear DC
grid snapshot. The applicant explicitly selects which offered changes may be
considered. The objective is the least additional companion load at an **exact**
target demand, with declared tie order original, switching, relocation.

| Request | Original topology at bus82 | Switching branch63 allowed at the same site | Relocation to bus20 also allowed |
| --- | --- | --- | --- |
| 1,000 MW | 156.092350 MW companion at bus80 | 0 MW companion; switching selected | 0 MW companion; switching selected before relocation |
| 1,150 MW | No offered construction | 0 MW companion; switching selected | 0 MW companion; switching selected before relocation |
| 1,250 MW | No offered construction | No offered construction | 0 MW companion; relocation selected |

The strongest full-information linear optimizer reproduces every answer. That is
the intended control: the compact offer preserves the useful decision for this
request family. It does not outperform the optimizer. When the stronger
same-site topology alternative is permitted, the instrument stops requiring the
156 MW companion in the 1,000 MW case. A 2,000 MW request is refused in all three
offered modes; this is not a claim of universal impossibility.

These DC numbers must not be interchanged with the separately checked nonlinear
AC witness values in the topology campaign. Convex interpolation of DC dispatches
does **not** prove AC feasibility, contingency security or operational permission.
The source is an approximate research grid for 15 July 2024 at 16:00, not an
operational Maryland utility model or a current capacity offer.

## Why the arrangement could matter

An engineering discovery has greater practical reach if others can ask new
questions of the retained capability. Here, an operator can issue a bounded
offer, an applicant can search specific combinations without running or receiving
the full network model, and the operator can reconstruct the selected dispatch
before acceptance. The applicant sees which permission changes the outcome and
which companion, if any, the arrangement actually needs.

The potential beneficiaries are connection applicants, operators and productive
companions. The economic hypothesis is that a small, checkable offer can reduce
repeated exploratory coordination and support conditional proposals for useful
capacity. A real arrangement would require operator-backed data and permission,
qualified AC/security studies, appropriate control and protection, voluntary
counterparties and explicit obligations. This prototype establishes none of those
commercial conditions and records no revenue or funding. They are next tests,
not reasons to erase the useful construction already demonstrated.

## Evidence and constructive method

`reproduce.py` builds a full-information operator model with explicit branch-flow
variables. It solves support directions and refines every projected polygon
facet. There are three separate modes, 22 vertices and 90 support LPs. Each vertex
retains a full dispatch and a content digest. The operator witness file is
312,118 bytes; it stays separate from the applicant's 6,169-byte offer.

`constructor.py` only reads that offer. It intersects polygon edges with the
requested target and chooses the lowest companion requirement. No model, solver
or network request is available to that construction function. Its output uses
at most two adjacent vertices. The full-model checker blends their operator-held
dispatches, binds the result to the submitted target/companion/mode, and checks
balance, Ohm's law, generation, thermal and angle limits directly.

Because the modeled feasible set is linear and convex, a convex combination of
same-mode feasible dispatches remains feasible. Conversely, independently
maximizing each outward polygon facet bounds the entire projected feasible set.
Feasible vertices plus all matching supporting bounds establish the projection
to the stated numerical tolerance. Modes have different physical constraints and
must never be combined in a common convex hull.

The [producer result](RESULT.json) records all nine registered request/permission
arms and 688 boundary/seeded-request membership comparisons, with no mismatch
against the full model. Sixteen malformed, stale, tampered or mismatched inputs
are rejected. The independently authored
[review](independent/REVIEW.json) reconstructs a different sparse angle/flow LP
directly from the source. It checks all 22 vertices and all 22 supporting facets,
48 fresh target/permission arms and 27 adversarial cases. The original reviewer
found nonfinite-number and wrong-demand acceptance gaps; they were repaired and
the recorded independent review identifies the repaired source hashes.

The separate [browser review](independent/BROWSER-REVIEW.json) checks the
JavaScript constructor against those 48 independent requests, replays all 36
feasible decisions, and compares its full verification model with the raw source.
Ten Node test groups include malformed input and concurrent mutation attempts.
The asynchronous verifier snapshots caller-owned data before any digest await,
so an edited request, topology mode or grid cannot enter between checking and use.

This is floating-point numerical evidence, not a formal exact-arithmetic proof.
The retained full-model source has SHA-256
`d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410`;
the released offer has SHA-256
`d280bc789d5a32efd7ebd1fa1fbc92d3070e2225260e843afdc07fdc71a7a4c4`.

## Reproduce and verify

The original generation used Python with NumPy 2.3.5 and SciPy 1.17.0. The
independent reviewer uses a separate sparse formulation and the HiGHS dual-simplex
path. Different numerical-library versions can choose different valid dispatch
vertices; qualification compares the resulting mathematics and source identity,
not incidental optimizer basis choices. The released browser payload deliberately
pins the exact retained offer, witnesses and verification model.

From the repository root, fetch the pinned small research sources with the
existing source fetcher, then replay the retained independent check:

```sh
python campaign/capacity-genesis-20261129/fetch_sources.py
python campaign/connection-discovery-20261129/independent/review_offer.py \
  --source campaign/capacity-genesis-20261129/.cache/16h-maryland_model.json \
  --subject campaign/connection-discovery-20261129 \
  --out /tmp/connection-discovery-independent-review.json
node --test tests/connection-discovery.test.cjs
node campaign/connection-discovery-20261129/independent/review_browser.cjs \
  campaign/capacity-genesis-20261129/.cache/16h-maryland_model.json \
  docs/research/frontier-omega-alpha/economic-lab \
  campaign/connection-discovery-20261129/independent/REVIEW.json \
  /tmp/connection-discovery-browser-review.json
```

To regenerate the exploratory operator offer, copy this campaign directory to a
temporary directory and run its `reproduce.py --source /absolute/path/to/source`.
The generator writes its offer, witnesses and result next to itself. Do not
silently replace the released payload or the pinned browser digests with a newly
selected optimizer basis.

## Browser integration

Load `connection-discovery-core.js` and `connection-discovery-data.js`. The
constructor requires only the verified offer. Full replay additionally requires
the already published `capacity-genesis-data.js` model.

```js
const core = FrontierConnectionDiscovery;
const data = CONNECTION_DISCOVERY_DATA;
const offer = await core.openOffer(data.offer_text);
const request = {target_mw: 1000, allowed_modes: ['original', 'switch-63']};
const choice = core.construct(offer, request);
const receipt = await core.verifyConstruction(
  offer, choice, data.witness_text, CAPACITY_GENESIS_DATA, request
);
```

`construct` returns `constructed-dc-research` with mode, buses, target/companion,
convex weights and alternatives, or `no-offered-construction`. Verification
requires the current request independently of the submitted choice and returns
`verified-dc-research` only after source/payload/model binding and physical replay.
Any edited amount or mode should clear the prior verification in the interface.
All monetary amounts, contract consent and utility decisions remain outside this
numeric constructor.

## Primary basis and scope

- [Microsoft GridSFM dataset and source use limits](https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid): geographically grounded approximate research models, not detailed operational, financial or regulatory decision inputs. Pinned revision `2d770f48cb79cd8e5eae662a780edcb3ecec6c14`; the earlier CAPACITY GENESIS campaign retains the license and hashes.
- [Luo et al., equivalent projection for coordinated scheduling](https://doi.org/10.3390/smartcities9030044), 27 February 2026: an established method for reducing private local constraints to public boundary variables. This work adopts the projection idea; it establishes no secrecy theorem.
- [IEEE PES, Flexible Interconnection for Large Loads](https://resourcecenter.ieee-pes.org/conferences/general-meeting/pes_cvs_gm26_080426_sblc5_sld), 7 August 2026: existing flexible interconnection and dynamic-envelope practice. The general industry concept is not claimed as this project's discovery.

The related flagship dependency is the published OUT-EXECUTE principle of
retaining a useful boundary contract together with attaining witnesses; here the
actual executable contract is a fixed two-port DC polygon. A changed source,
topology, generator bound, baseline demand, time snapshot, physics model or
requested port requires reissuance. It must not be silently carried into a new
network or nonlinear operating regime. This retained instrument enables fresh
requests; it does not establish a superior autonomous discovery method.
