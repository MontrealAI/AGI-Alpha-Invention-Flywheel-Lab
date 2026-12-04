# CAPITAL RELEASE Ω — first inverse-capacity experiment

**Opportunity hypothesis:** as frontier research agents become capable of inventing task-specific optimization algorithms, own and operate a portfolio of constraint-release instruments. Instead of selling a better answer, identify productive capacity that can be made available for another operation without violating existing commitments. Proposed capture: licensing or negotiated gain-sharing on independently measured avoided capacity expenditure, where contracts and operational validation permit. No such agreement or valuation is asserted.

## Why now

[Albrecht et al., 13 November 2026](https://arxiv.org/abs/2611.17682) report frontier-agent-written scheduling algorithms competitive with commercial solvers; [METR, 20 November 2026](https://metr.org/blog/2026-11-20-q4-2026-capability-update/) reports strong but not universally superior optimization performance; [REE, 25 November 2026](https://arxiv.org/abs/2611.34646) reports gains on iterative research tasks. These are external observations, not our achievement. The interestingness judgment is the inverse question: what equipment could be available to other work while preserving every scheduled operation's commitment? Traditional capacity planning, flexible job shop optimization, and commercial CP/MIP solvers are strong alternatives. The mechanism is not claimed to be novel or impossible before November.

## Executed experiment

Seven public flexible job-shop instances and published schedules from the November study's [supplement](https://github.com/andrealbrechtl/agent-heuristics-jobshop-supplement/tree/f0a84fe5eaea6a27357d4c413298cf57bf278818/6_fjsp_behnke_mode_C). Cases selected before computing: 1,21,41,26,46,31,51 (small and larger, varying declared machine counts). Each source blob identity is retained. The source files are not redistributed. All inputs use one-based instance machine IDs and zero-based schedule IDs. The verifier checks every row, machine eligibility/duration, identical start, finish no later than published, job precedence, nonoverlap and the makespan. The stronger constraint is every operation's time promise, not only aggregate completion.

| Case | Declared | Published active | Greedy reassign | Global bounded search | Operations | Deadline | Outage alternatives |
|---|---:|---:|---:|---:|---:|---:|---:|
| behnke1 | 20 | 20 | 20 | 20 | 50 | 90 | 0 |
| behnke21 | 40 | 30 | 26 | 26 | 50 | 85 | 1 |
| behnke41 | 60 | 29 | 27 | 27 | 50 | 87 | 0 |
| behnke26 | 40 | 39 | 34 | 34 | 100 | 113 | 2 |
| behnke46 | 60 | 54 | 43 | 40 | 100 | 114 | 5 |
| behnke31 | 40 | 40 | 39 | 39 | 250 | 226 | 0 |
| behnke51 | 60 | 58 | 52 | 51 | 250 | 218 | 3 |

Already-idle machines are **not** credited to FRONTIER. The constructive candidate tries to withdraw active equipment, first with a direct greedy reassignment of only displaced operations, then with a bounded global assignment search when greedy fails. Each search has a 1,500-node cap; failures and limits are counted; no minimum machine count or superiority to full CP/MIP rescheduling is claimed. The successor uses the retained fixed-time compatibility and schedule to test feasible one-at-a-time outages with reserve machines limited to the original active set. Outage options are alternatives, not simultaneously free capacity. Machine IDs across unrelated instances do not represent the same physical machines. Source-reported makespans are checked, not new records.

## Reproduce

Download matching instance and schedule at the pinned source revision; run `node capacity.cjs path/to/behnke21.fjs path/to/behnke21.sched`. See evidence.json for original, greedy and candidate certificates and counts; one full successor witness per successful case. The computation was actually executed with the code in this file during the assistant-led investigation. No model-mediated autonomous discovery or commercial test is claimed.

## Decision

A valuable economic hypothesis is worth further attention if it frees *additional active capacity* beyond a competent published schedule and trivial idle-machine detection. If it only ties the greedy control, the mechanism still gives a useful certificate but not an algorithmic advantage. A strong commercial optimizer on the same inverse objective is the next decisive alternative. The frontier-enabled economic asymmetry is a prospective business thesis about the speed and breadth of creating specialized constraint-release assets, not proven by the fixed-start algorithm alone. Customer acceptance/payment are not opportunity-MVP gates; genuine usefulness and taste are.
