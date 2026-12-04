# Exact comparison, mathematical certificate and capacity options

**Decision: pursue research, not a qualified frontier-specific economic breakthrough.**

Independent parsing and integer time-slot occupancy checks against the seven pinned original benchmark files passed all original, greedy and candidate witnesses, and one retained outage witness per applicable case. Changing a start time was rejected on every case.

An actual local SciPy 1.17.0/HiGHS mixed-integer solve reached 40 active machines at zero reported gap, both with the 54 originally active machines and with all 60 declared machines available. The heuristic therefore ties a competent conventional method (which solved in milliseconds on this small instance). No special AI algorithmic advantage.

The exact result is stronger than trusting that solver. An integer dual certificate assigns a nonnegative weight to machine-time slots, with total weight at most one on each machine. Every eligible fixed-start/no-later-finish assignment covers its operation's integer alpha weight; nonoverlap prevents double counting. The 100 alpha weights sum to 40. The independent check tested all 192 admissible alternatives and all 60 machine budgets. A 40-machine witness matches the bound. Hence 40 is a proven minimum for this restricted objective, not for unrestricted rescheduling. A planted inflated certificate was rejected.

All 60 single-machine exclusions were also solved: 33 infeasible, 24 admit 40 active machines (18 of these were originally active), 3 require 41, 42, and 41 machines. Exclusion results are solver-reported, not individual independently verified infeasibility certificates. These are alternative single-machine commitments; not simultaneous release. The actual Python solve operated on a 1990-byte compact derived transcription, whose FNV cross-check and byte count match the pinned original input. The SHA-256 in exact-review.json identifies the locally measured transcription. The exact witness and dual were separately checked directly on the original sources.

Reproduce the independent proof without SciPy:
`node verify.cjs behnke46.fjs behnke46.sched exact-review.json lower-bound-certificate.json`
Obtain the input files from the [pinned public supplement](https://github.com/andrealbrechtl/agent-heuristics-jobshop-supplement/tree/f0a84fe5eaea6a27357d4c413298cf57bf278818/6_fjsp_behnke_mode_C). The supplied exact_options.py is a standalone adapter reproducing the conventional model from those original files (the timed original run used compact input). No copied raw third-party source files. No physical factory, monetary value, commercial exclusivity, autonomous open-ended invention or recent-advance necessity proven.

The economic successor is the capacity-option map: differentiate indispensable equipment from substitutable equipment at minimum active count, and expose the tradeoff where capacity must be increased to release a particular asset. Real capacity commitments require site-specific operational constraints and authorization.

## Next exploration
The actual opportunity is to build an inventory of constraint-specific productive means, then license or operate them or negotiate a share of verified avoided cost/extra output. Do not pretend this fixed-window MIP is a breakthrough. The next search should target new domain-specific constraints and transformations whose construction/verification was previously uneconomic, and preserve both the working assets and failures. No production/payment/full-cost records are required to recognize an opportunity worth investigating.
