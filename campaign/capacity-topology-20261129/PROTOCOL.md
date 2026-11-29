# Prospective topology-opportunity probe — 2026-11-29

These entries preserve the sequence of working decisions written before their
corresponding local executions. The public commit packages protocol and results
together; this is an internal prospective record, not an earlier publicly
registered or independently time-stamped protocol. No acceptance threshold was
changed to relabel an earlier failed screen.

## 1. High-leverage productive companions

Reuse the unchanged Maryland peak-hour GridSFM input from
`campaign/capacity-genesis-20261129`, source SHA-256
`d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410`.

**Question, frozen before the scan:** does screening for small companion
requirements, rather than maximum absolute MW gain, reveal a materially stronger
enabling arrangement than the already-published target 82/helper 80 pair?

Finite development search:

1. Solve all 165 standalone DC controls.
2. Rank positive nodal dual values, interpreted as marginal target-capacity
   increase per MW of a new companion variable.
3. For the twenty highest pairs, solve with companion upper bounds of 1, 5, 10,
   25 and 50 MW.
4. Preserve all selected pairs and solve outcomes. Inspect source constraints
   responsible for a striking ratio before interpreting it.

No line, generation, rating, base demand or angle limit changes. All alternatives
have identical freedom to redispatch the existing generators. The target and
companion are source-model locations, not controlled physical sites.

A candidate merits the next investigation if it provides at least 50 MW of
incremental fixed-target capability with no more than 25 MW of productive
companion in this unchanged DC model. This is a declared prioritization threshold,
not a universal economic threshold. Any promising case then requires AC checking
and explicit strong alternatives. DC alone establishes neither a physical grid
limit nor a commercial opportunity.

Known complete alternatives include relocation, spatial/temporal workload routing,
reactive compensation, storage, generation, grid-enhancing technologies and
reinforcement. Complete costs and actual rights are unknown; do not invent them.
A useful opportunity-level prototype does not first need sales or payment.

## 2. Stronger conventional alternative: topology

**State before the next solve:** the small-companion screen failed its declared
threshold. Source inspection shows target 82 has four modeled 330 MVA transformers
and a short 302.5 MVA link to companion 80. Ordinary transmission switching could
remove the loop-flow obstruction without another productive load.

Freeze this comparison: open branch 63 (80→82), then enumerate every individual
active non-transformer branch opening. Keep every original demand, generator
bound and surviving line/angle bound. Record all outcomes. A feasible island
balance is not dynamic or security qualification. No physical operation is
performed or authorized by the model experiment.

This is a stronger competing construction, not a new algorithm claim or a
retroactive success requirement for the historical CAPACITY GENESIS experiment.
The separate independent reviewer may extend the complete alternative set to
all branches, including transformers; preserve that extended denominator
separately from the initial 251 non-transformer screen.

## 3. AC and outage characterization

**State before confirmation:** branch 63 is the strongest member of the initial
251-removal DC scan at fixed target 82.

Test the same frozen topology with full AC equations, at unity and 0.95 lagging
power factor. Keep original demands, generation active/reactive bounds, voltage,
thermal, angle and shunt constraints. Try DC and source initializations with
PIPS 565, and source initialization with PIPS 560. Retain failed starts as
numerical failures, never as proof of infeasibility. A direct complex-admittance
checker must accept nodal balance and bound errors no larger than 2×10⁻⁶ per unit
before a witness is considered usable. The browser's existing stricter 10⁻⁶
balance tolerance is unchanged and must also pass for published browser data.

For the original and branch-63-open modes independently, compute maximum target
capacity after every additional individual active branch outage. Both modes
receive unrestricted post-event generator redispatch, with all original demands
served. Record pre-existing infeasible contingencies; do not hide them.

This is an optimistic DC characterization. It does not require a common
pre-contingency dispatch, bound redispatch time or ramps, test transients,
qualify protection/fault clearing, or establish actual equipment switchability.
A universal N−1 operational claim is forbidden, including if all separate LPs
were feasible. Independent synthetic sensitivity diagnostics are separate arms,
not source-calibrated uncertainty or changes to the original comparison.

## 4. Frozen transfer to a separate source snapshot

Before solving the 04:00 input, record exact identities from the same pinned
revision `2d770f48cb79cd8e5eae662a780edcb3ecec6c14`:

- `04h/maryland_model.json`: SHA-256
  `378bb05267d9b8e9bdd5bda4e8f4e96c5ae8ce60033b83fc4e2e0d6c26b6d7ed`.
- `04h/maryland_ac_results.json`: SHA-256
  `d3b5d822520dfde8b1b36adcfa28acacabdc9a04cf2201327218ccd4ecda4632`.

Check that branch 63 still has endpoints 80→82, circuit key
`94723_53055356_115.0_0`, and unchanged electrical parameters. Freeze the same
target 82 and switch 63; perform no new branch search.

Compare original target alone, original target with companion 80, and switched
target alone in DC. In AC, compare original and switched target alone at both
power factors, first with DC/PIPS 565. Try source/PIPS 565 only if that initial
attempt fails. Retain every original demand and all source limits.

This is a fresh snapshot for this investigation, not an independently observed
physical grid or a different geography. Shared topology and inferred parameters
limit its independence. Keep failed transfer outcomes if any; do not select a
new branch after seeing the result.
