# FRONTIER Ω IGNITION — reviewable flagship showcase

## Inspected demonstration

**ROBUST CONNECTION PASSPORT Ω**

A mission-specific screening construction asked whether one fixed, previously discovered topology action—opening public-model branch 63 (80 → 82)—could support an authored **900 MW fixed-site request at bus 82** under every single source-branch contingency in both available Microsoft GridSFM Maryland snapshots.

This is the successor sequence:

1. [continuation PR #441](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/pull/441);
2. [negative bubble-column consequence PR #598](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/pull/598);
3. merged Capacity Genesis and Connection Discovery normal-state evidence;
4. this prospective robustness test.

It does not duplicate the separate hourly ALPHA commercial task.

## Registered test

Construction freeze: `0d078a6cf1f77f267efffcbb446ee72d09ba410d`  
Prospective registration: `ddb2287c9a95092715efc9544362c1d1aa556c07`

The test removed every originally active source branch other than branch 63, one at a time. For each contingency it compared:

- the fixed branch-63 construction;
- the original topology;
- the original topology with companion injection at bus 80.

For the preregistered worst contingency it additionally exhausted:

- every eligible further corrective branch opening;
- relocation to every source bus.

The exact acceptance rule required the fixed construction to solve, support at least 900 MW, and improve the direct topology by at least 10% for **every** contingency in **both** source snapshots.

## Exact prospective verdict

# **FAIL — PASSPORT REFUSED**

| Source snapshot | Contingencies | Infeasible fixed-action solves | Below-900 MW cases | Minimum solved fixed capacity |
|---|---:|---:|---:|---:|
| 04h | 384 | 31 | 32 | 539.780839 MW (outage 210) |
| 16h | 384 | 30 | 30 | 961.002793 MW (outage 107) |
| **Total** | **768** | **61** | **62** | — |

The fixed action retained a useful peak-hour result in its weakest solved case: **961.002793 MW**, versus **832.986141 MW** for the original topology and **941.789504 MW** target capacity with **92.505736 MW** of companion injection. That does not rescue the registered consequence.

At 04h outage 210, the fixed construction, original topology and companion arrangement all converged to **539.780839 MW**. At the registered worst contingency, outage 22, all three arrangements were infeasible. All **383** eligible corrective-opening attempts and all **165** relocation-bus attempts were also infeasible in that model state.

The exact failed-branch lists, source byte identities, counts, floating-point results, full-result hash and reproduction command are preserved in [CONTINGENCY-RESULT-SUMMARY.json](CONTINGENCY-RESULT-SUMMARY.json).

## Earlier protocol failure preserved

The first four-hour registration was **not executed** because the pinned publisher revision contains only `04h/` and `16h/`; the registered `00h/`, `08h/`, `12h/` and `20h/` paths do not exist. No substitute was made. See [SOURCE-FAILURE.md](SOURCE-FAILURE.md).

## Flagship admission

**WITHHELD.**

This is a reviewable public failure showcase, not an admitted FRONTIER Ω flagship and not a breakthrough. It shows that the normal-state branch-63 gain does **not** establish a resilient 900 MW beneficiary consequence under the registered contingency rule.

The model is synthetic/approximate and the analysis is DC. It does not establish operator feasibility, islanding policy, load-shedding treatment, AC voltage/reactive feasibility, dynamics, protection, branch switchability, construction feasibility, approval, real demand, beneficiary acceptance, economics or physical delivery.

## Costs and identities

- Public bytes read: **622,597**
- Independent execution wall time: **109.223515 seconds**
- GitHub Actions billing: **not incurred**
- Complete system cost: **unknown and unmeasured**, including construction, protection, dynamic stability, voltage/reactive support, curtailment, switching, legal, transaction, implementation and lifecycle costs
- Source: Microsoft `GridSFM_US_power_grid`, revision `2d770f48cb79cd8e5eae662a780edcb3ecec6c14`
- Exact source SHA-256 identities are in the result summary.

## Reproduction

From this directory, with the pinned requirements:

```bash
python fetch_contingency_sources.py
python evaluate_contingencies.py
```

The execution regenerates the complete 1,042,927-byte result whose SHA-256 is:

`ef65e81f2b07d111c3a0799e8faedf0145b65ca8a83eac9d996b90dd69bc75f4`

## Exact remaining decision for Vincent

Choose one:

1. **Authorize the real beneficiary pilot evidence path:** supply or authorize access to a beneficiary/operator-owned network model, a genuine fixed-site demand record, the approved contingency/islanding/load-shedding policy, branch-63 switchability status, full AC/dynamic/protection study scope, complete cost inputs, and an eligible independent beneficiary/operator acceptance record.
2. **Close or pivot this candidate:** retain the normal-state discovery as a bounded public-model result, but stop treating it as the next flagship route.

Those records require private inputs and an external participant or operator. They cannot be manufactured under current public-engineering authority. No invitation, purchase, deployment, merge, external publication or breakthrough announcement was made.
