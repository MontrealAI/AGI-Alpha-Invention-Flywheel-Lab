# Grid productive complements — prospective probe

Question frozen before the solve: in the released peak-load Rhode Island model,
can adding nonnegative useful load at a second node increase the extra load
attainable at a first node, through counterflow, with the same generation, line
and existing-load constraints?

Sources: Microsoft GridSFM_US_power_grid dataset revision
2d770f48cb79cd8e5eae662a780edcb3ecec6c14, strict-L0 source solutions; code schema
at microsoft/GridSFM revision 1ca775fd436d7ce013a1c0ab946e61ac7ef59ad6.
First case Rhode Island (11 buses, 4 generators, 17 branches, no DC interfaces).
Second supplied case Delaware (33 buses) is exploratory successor, not withheld.

One-node conventional control: maximize additional active power demand at each
bus with ordinary linear DC optimal power flow. Candidate: same maximization
with nonnegative additional active demand permitted at one more bus. Original
load cannot be shed. No additional generator, changed branch rating, line,
voltage relaxation, storage, financing, or market revenue. We search every
ordered distinct pair. Each alternative has identical freedom to redispatch
existing generators. Extra loads have unity power factor in AC replay.

DC is a screening approximation. Any promising candidate must survive full
AC power balance, both-end apparent-power thermal constraints, original voltage,
generation active/reactive, and angle bounds. Reproduce original AC witness
before trusting the validator. Numerical feasible witness is a lower bound;
local failure is not impossibility. No grid-operation or commercial feasibility
is asserted from this approximate geographically grounded research dataset.

Positive result means a specifically identified complementary modeled production
opportunity. A conventional solver is the constructor and full comparator;
there is no algorithm superiority claim. A trivial gain or source-model artifact
is not an exceptional economic discovery. Negative result is retained compactly.

## Extension after two negative screens

Rhode Island: all 110 ordered pairs zero gain. Delaware: all 1,056 ordered pairs
zero gain within numerical precision. Maryland is the next finite source case,
chosen because the source authors' published placement example reports active
congestion there. Search all single locations, then every ordered pair (or
explicitly report a partial scan if resource limitations intervene). No changes
to admission or physical assumptions. Total-current-generation capacity and
best single-site capacity must accompany any paired result. Dataset DC links
encode signed affine losses; negative modeled loss is a source-model limitation,
not generated energy or an economic finding.
