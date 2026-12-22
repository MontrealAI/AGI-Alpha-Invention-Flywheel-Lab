# Prospective registration

Registered before holdout source download or outcome inspection.

- Construction frozen at `87e2e00d4baf26cd9040cc38052930f0fcb6a129`.
- Machine-readable registration committed at `9e1bb16e9e9aa48eb42c849238f48c47ae8630fa`.
- Public source: Microsoft `GridSFM_US_power_grid`, revision `2d770f48cb79cd8e5eae662a780edcb3ecec6c14`.
- Unseen holdouts: `00h`, `08h`, `12h`, `20h` Maryland model and source AC-result records.
- Authored beneficiary consequence: issue a screening passport for an additional fixed-site 900 MW request at bus 82.
- Frozen construction: open source branch 63, whose registered endpoints are 80 → 82.
- Finite stop: exactly four hours once; no post-inspection changes.

## Exact prospective acceptance rule

Every hour must satisfy all six conditions:

1. original-topology DC solve succeeds;
2. fixed-action DC solve succeeds;
3. fixed action supports at least 900 MW;
4. fixed action improves the original topology by at least 10%;
5. fixed action reaches at least 90% of the strongest per-hour exhaustive single-branch-opening result;
6. branch 63 is originally active and retains endpoints 80 → 82.

Across the four hours, every condition must pass and the original topology must be below 900 MW at least once.

## Comparators

1. original topology at the same site;
2. exhaustive, per-hour adaptive search over every active single-branch opening;
3. original topology with an unconstrained companion injection at bus 80;
4. free relocation to the best bus in the original topology.

All failed solves, source byte identities, elapsed runtime, known execution venue and complete-cost unknowns must be preserved.

## Flagship rule

A prospective PASS is necessary but not sufficient. The strict public flagship remains withheld unless authorized evidence establishes a real beneficiary consequence using an operator-grade model, full reliability analysis, actual fixed-site demand, implementability and complete costs. This run cannot convert a public approximate DC model into an approval or physical result.
