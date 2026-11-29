# A stronger connection route in the same research grid

**A modeled topology opportunity, independently checked in DC and AC.**
The retained constructor asks whether the valuable fixed-site outcome can be
attained without the companion load required by the earlier
[CAPACITY GENESIS arrangement](../capacity-genesis-20261129/README.md).
It identifies one branch whose modeled disconnection frees more capacity at the
same target. Transmission switching is established engineering; the finding is
this source-bound arrangement and its comparison, not invention of that method.

## The finding

Keep the target at bus 82, every original demand, all existing generators and all
surviving voltage, thermal, angle and generator bounds. Disable only branch 63,
the source's 115 kV, 0.474 km link from bus 80 to bus 82. No new line, generator or
companion demand is introduced.

| 16:00 model | Original target alone | Original target with companion 80 | Target with branch 63 open | Companion required by switched route |
| --- | ---: | ---: | ---: | ---: |
| DC LP | 774.036706 MW | 1,062.834551 MW | **1,178.892381 MW** | 0 MW |
| AC, unity power factor | 782.368272 MW | 1,043.902382 MW | **1,151.022194 MW** | 0 MW |
| AC, 0.95 lagging power factor | 760.479377 MW | 995.564694 MW | **1,102.842619 MW** | 0 MW |

At unity power factor the switched AC point adds **368.653922 MW, or 47.12%**,
relative to the original target-alone point. It also exceeds the paired target
by 107.119812 MW while removing that arrangement's 193.717574 MW companion obligation.
The DC points carry numerical primal/dual certificates. AC points are independently
checked feasible operating points from conventional nonconvex optimization;
**global AC optimality is not established**. DC is an approximation, not a rigorous
AC upper bound.

This changes the prospective construction: first investigate a permissible
network configuration before building a large supporting electrical load.
A fixed-site process might value that capability. The present input does not
identify such a customer, establish equipment switchability, secure rights to
capacity or price the alternative.

### The comparisons that prevent overclaiming

The original pair serves 1,269.396334 MW of total additional DC demand across its
two sites, more than the switched target's 1,178.892381 MW. The target-specific
benefit therefore does **not** prove the switched arrangement economically
dominates a valuable two-site enterprise. With unrestricted relocation, the
original grid already admits 1,319.108320 MW at its best single location. No buyer
is invented whose site cannot move.

An independent enumeration extended the initial 251 non-transformer removals to
**all 385 active branches**, including transformers. Branch 63 is the unique best
one-removal choice for this DC fixed-target objective. This is not a global
optimum over multiple switching operations, investment, storage, compensation,
load scheduling, different sites or all business arrangements. A conventional
complete planner is allowed these same options; no AI-versus-optimizer advantage
is asserted.

## How this result was found

The [prospective protocol](PROTOCOL.md) preserves the sequence. A first question
looked for a particularly small productive companion with high target-capacity
leverage. It solved 165 standalone controls and 100 capped cases from 20
highest positive-dual pairs. Its declared prioritization threshold—at least 50 MW
extra target capacity with at most 25 MW companion—**failed**. The best such
25 MW companion still belongs to the earlier 82/80 arrangement and yields 36.35 MW.
That threshold is a search choice, not a universal economic or scientific rule.

Inspection then identified a short path between two nearby modeled substations.
The stronger conventional alternative was frozen and tested: remove one existing
non-transformer branch while keeping the target and surviving network obligations.
The 251-case screen selected 63. A separate reviewer rebuilt the problem with
explicit branch-flow variables, a different HiGHS algorithm and per-component
angle references, and extended the comparison to all 385 branches and 165
relocations. It reproduced the result, confirmed the switched network stays
connected, and found that allowing companion 80 after switching adds no target
capacity in the DC optimum.

The initial AC confirmation made six attempts: two power factors, DC and source
warm starts with PIPS 565, and source starts with PIPS 560. Four converged; the two
PIPS 560 starts failed numerically. Failed starts are retained as outcomes, not
interpreted as infeasibility. Both successful starts agree at each power factor.
The selected complete operating states are in `witnesses/`; duplicate calculated
branch-flow lists are omitted because independent checkers recompute them from
the raw source and bus/generator state.

## Fresh-snapshot transfer

After selecting 63, the protocol froze the same target and branch before solving
the separate 04:00 snapshot from the same source revision. The branch's endpoints,
circuit key and electrical parameters were checked before execution; there was
no new branch search or tuning.

| 04:00 model | Original target alone | Same frozen switch 63 | Change |
| --- | ---: | ---: | ---: |
| DC | 804.869875 MW | 1,056.632760 MW | +251.762885 MW |
| AC, unity power factor | 812.467620 MW | 1,035.548933 MW | +223.081313 MW /27.46% |
| AC, 0.95 lagging power factor | 787.335829 MW | 1,033.688044 MW | +246.352215 MW /31.29% |

All four 04:00 AC attempts converged from the first declared DC initialization.
This supports reuse across **two modeled snapshots**. It is not an annual study,
a new geography, an independent physical measurement or proof of universal
transfer. The topology and many inferred parameters are shared by the snapshots.

## Security and uncertainty: boundaries with executed evidence

A deliberately optimistic post-event DC screen allowed the same unrestricted
generator redispatch in each outage state. It tested 385 individual branch outages
in the original topology and 384 further outages after 63 was opened. The same 30
outages are infeasible in both; the independent reviewer found all 30 disconnect
the network. Among 354 common feasible outages, fixed-target capacity improves in
every case after opening 63. The smallest improvement is 128.016652 MW. The lowest
feasible-outage capacities are 541.115305 MW original and 961.002793 MW switched.

**This does not qualify N−1 operation.** Thirty tested contingencies still fail.
The separate LPs do not establish a common preventive dispatch, time-feasible
redispatch, transient behavior, frequency/voltage stability, protection,
fault-clearing or utility approval. Do not convert the comparison over feasible
cases into a claim covering all outages.

The independent review also executed synthetic sensitivity arms. Raising the
modeled rating of 63 by 50% gives the original topology 1,184.593275 MW, slightly
more than the switched route. With all baseline demands increased 20%, both
routes reach 569.231504 MW and the switching advantage disappears. Changing the
line reactance by a factor of ten reverses the ranking. These are deliberately
specified diagnostics, **not calibrated uncertainty bounds** or evidence that
those modified grids exist.

The source is Microsoft's geographically grounded **approximate research grid**.
Its topology, line parameters, parallel circuits and transformer capacities are
inferred; the two nearby bus groups have four modeled 330 MVA transformers each.
The large result can depend on those inferred details. It is not a statement
about the operational Maryland grid or an instruction to operate a breaker.
The decisive physical continuation needs an operator's validated model,
permitted operating actions, switching/security studies and the actual valuable
connection requirement.

## A usable connection constructor

The companion [Connection Discovery instrument](../connection-discovery-20261129/README.md) turns these compared modes into an executable connection-design question. Its projected demand envelopes and recovered dispatches are strictly DC; the independently verified AC points here remain separate evidence.

## Reproduce and retain

From this directory, Python 3.12 and the pinned open-source dependencies suffice:

```bash
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python fetch_sources.py
OPENBLAS_NUM_THREADS=1 .venv/bin/python reproduce.py
OPENBLAS_NUM_THREADS=1 .venv/bin/python reproduce.py --ac
OPENBLAS_NUM_THREADS=1 .venv/bin/python independent/review_switch.py \
  --input .cache/16h-maryland_model.json --out .cache/independent-dc.json
OPENBLAS_NUM_THREADS=1 .venv/bin/python independent/extra_checks.py \
  --source .cache/16h-maryland_model.json \
  --base-review .cache/independent-dc.json --out .cache/independent-diagnostics.json
OPENBLAS_NUM_THREADS=1 .venv/bin/python independent/review_transfer.py \
  --input .cache/04h-maryland_model.json --out .cache/independent-transfer.json
OPENBLAS_NUM_THREADS=1 .venv/bin/python verify_retained.py
OPENBLAS_NUM_THREADS=1 .venv/bin/python browser_data.py --patch \
  --output .cache/capacity-topology-patch.js
```

The original `capacity-genesis-20261129` constructor/AC adapter is an explicit
repository dependency, reused by `grid.py` and `reproduce.py`. The independent
checkers import neither the discovery producer nor its optimizer formulation.
`browser_data.py` emits either the complete source-derived switched model or a
compact patch bound to the exact original model. Apply the patch by removing
only branch 63 and replacing its DC/AC witnesses. Never combine states from
different topologies or treat an interpolated DC state as an AC witness. The
existing `CapacityGenesis.verify` and `verifyAC` numerical tolerances are unchanged.
The model digests use Python's sorted-key compact JSON convention, inherited
from CAPACITY GENESIS. They are release-bound identifiers; a browser must not
recompute them with JavaScript's different floating-point JSON formatting or
mistake a supplied hash field for source authentication. Source replay verifies
the native bytes and exact single-branch transformation.

`SEARCH-RESULTS.json` retains the search denominator and compact outcomes,
including failed attempts. `independent/DC-REVIEW.json` and `DIAGNOSTICS.json`
are compact reductions of independent receipts whose source receipt hashes are
retained. Full transient reports can be regenerated with the commands above;
large inputs and repeated logs are not committed. `witnesses/manifest.json` binds
the retained compact AC states and their original prototype hashes.

The useful asset is the source-bound question, competing-construction search,
replayable operating witnesses and their applicability limits. No model API,
paid solver, purchase, real grid action or transaction was used. Solver timings
are recorded; complete development/review resource cost and actual host/model
billing remain unmeasured. Revenue, physical-capacity ownership and commercial
advantage are unestablished. These gaps do not negate the opportunity-level
prototype, but they bound what it establishes.

## Sources

- Dataset: [Microsoft GridSFM_US_power_grid](https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid), revision `2d770f48cb79cd8e5eae662a780edcb3ecec6c14`, MIT license. Four exact input hashes are in `grid.py`; no mutable latest version is silently substituted.
- Source methodology and limits: [Microsoft Research, May 8, 2026](https://www.microsoft.com/en-us/research/blog/building-realistic-electric-transmission-grid-dataset-at-scale-a-pipeline-from-open-dataset/), and [the source paper](https://arxiv.org/html/2605.04289v1), especially topology and parameter estimation.
- Established mechanism: [PJM, Topology Control & Optimization](https://www.pjm.com/-/media/DotCom/about-pjm/advanced-technologies/topology-control-and-optimization.pdf); [Optimal Transmission Switching—Sensitivity Analysis and Extensions](https://documents.pserc.wisc.edu/documents/publications/papers/2008_general_publications/txswitch_extensions_final_03192008.pdf); [Understanding Braess' Paradox in power grids](https://www.nature.com/articles/s41467-022-32917-6).

**Learning:** a large supporting construction can be the symptom of an inherited
configuration. Compare changing that configuration before committing to the
supporting asset. Apply this lesson with equal obligations and explicit action
permissions; it does not make every removed connection beneficial.
