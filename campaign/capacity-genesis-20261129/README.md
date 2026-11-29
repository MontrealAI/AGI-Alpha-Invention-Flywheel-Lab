# Productive complements in an open-data-derived grid

An inspectable **modeled opportunity**, not an award of real power capacity.
The retained instrument discovers locations whose loads complement each other,
constructs operating points and checks the underlying physics. It uses ordinary
optimization; its asset is the reproducible question, constructor and witness,
not a claim to have invented optimal power flow.

## Finding

In the unchanged Maryland peak-hour research model, extra productive load at
bus 80 changes network flows so more extra load can be served at **fixed bus 82**.

| Model | Extra load at bus 82 alone | Extra load at bus 82 paired | Extra load at bus 80 | Increase at bus 82 |
| --- | ---: | ---: | ---: | ---: |
| Lossless DC, global LP certificates | 774.036706 MW | 1,062.834551 MW | 206.561783 MW | 288.797845 MW |
| Full AC, unity power factor | 782.368272 MW | 1,043.902382 MW | 193.717574 MW | 261.534110 MW / 33.43% |
| Full AC, 0.95 lagging power factor | 760.479377 MW | 995.564694 MW | 189.206253 MW | 235.085318 MW / 30.91% |

The AC values are independently checked feasible points from matched conventional
nonconvex optimizations, **not certified global optima**. Two different successful
initializations agree on the unity-PF single and paired values. Failed numerical
starts are disclosed in the evidence; solver failure is not infeasibility.

This is a fixed-location complement. A competent alternative allowed to relocate
all load to a favorable node can already absorb 1,319.108320 MW in the DC model,
more than this pair. We do not invent a buyer whose location is mandatory. The
commercial question is whether there are actual valuable fixed-site projects and
a useful companion load for which this construction removes a binding constraint.

## Physical and source boundaries

All original demands remain served. Generation P/Q, voltage, angle and line limits
are retained. AC verification checks both-end apparent power using complex
admittance equations. No generator or line was added and no source limit relaxed.
The companion load must operate; its loss can require primary curtailment. No
contingency, ramping, protection, dynamic stability or utility interconnection
approval is established.

The source is Microsoft's approximate **GridSFM_US_power_grid**, MIT licensed,
revision `2d770f48cb79cd8e5eae662a780edcb3ecec6c14`, file
`16h/maryland_model.json`, SHA-256
`d39ff477630a7c6376adf68be4e63d0664add2093796567e1c3e33f73b4a5410`.
It represents July 15, 2024 at 16:00 and uses inferred electrical parameters,
synthetic reactive compensation and EIA-derived generator placement. It is a
research model, not the operational Maryland grid. Its bus 80 and bus 82 are near
one modeled substation; names and coordinates are not a real estate recommendation.

Primary source:
https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid
and https://github.com/microsoft/GridSFM.
The source article already demonstrates load siting, so ordinary site ranking is
not claimed as our discovery:
https://www.microsoft.com/en-us/research/blog/building-realistic-electric-transmission-grid-dataset-at-scale-a-pipeline-from-open-dataset/.

## Search and retained negative evidence

The prospective question and unchanged acceptance scope are in `PROTOCOL.md`.
Rhode Island: 11 single-site and 110 paired solves, no complement.
Delaware: 33 single-site and 1,056 paired solves, no complement. Its native signed
HVDC loss equation can produce negative loss under reverse flow; no positive
claim is taken from it.
Maryland: 165 single-site solves, 451 explicit paired solves, 26,609 pairs excluded
by the incumbent LP's feasible dual certificate. A helper variable with nonnegative
reduced cost cannot improve the target. No black-box AI search or paid model was
run. Human/assistant judgment chose the question and the conventional constructor
performed the finite search.

## Reproduce the published evidence

From this directory, use Python 3.12 and the pinned dependencies. PYPOWER supplies
the conventional AC constructor; the independent AC checker uses NumPy directly.
No model API, paid solver or credential is required.

```bash
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python fetch_sources.py
OPENBLAS_NUM_THREADS=1 .venv/bin/python independent/review_dc.py
OPENBLAS_NUM_THREADS=1 .venv/bin/python independent/review_ac.py
OPENBLAS_NUM_THREADS=1 .venv/bin/python reproduce_browser_data.py
OPENBLAS_NUM_THREADS=1 .venv/bin/python verify_retained.py
```

`fetch_sources.py` retrieves only the three pinned small cases and validates every
input hash. It writes transient files into the ignored local cache; no full dataset
is downloaded or vendored. The default browser-data output is
`.cache/capacity-genesis-data.js`. To explicitly regenerate the checked-in website
asset, run:

```bash
OPENBLAS_NUM_THREADS=1 .venv/bin/python reproduce_browser_data.py \
  --output ../../docs/research/frontier-omega-alpha/economic-lab/capacity-genesis-data.js
```

The generator derives model fields directly from the hash-verified native input,
includes the complete dataset MIT license in `source.license_text`, and carries
three independent DC certificates and four retained AC operating witnesses. The
website can check the entire modeled network in the browser, including residuals,
generator bounds, line flows, voltage, shunts and power factor.

`verify_retained.py` goes further than checking internal consistency: it compares
every retained generator, branch, demand, voltage and shunt field against the
original hash-verified input. It then rebuilds the explicit-flow LP independently,
re-solves the three selected DC cases, checks primal/dual bounds, verifies the
retained witness hashes and replays all four full-admittance AC checks.
The executed result is retained in `SOURCE-BOUND-REPLAY.json`.

`independent/review_dc.py` does not import the discovery producer. Its explicit
branch-flow formulation differs from the producer's eliminated nodal formulation.
`independent/review_ac.py` constructs the full complex admittance matrix and does
not import the producer or optimizer. The recorded checks include 20 deterministic
replays of pairs excluded by the dual screen. Numerical checking is finite
precision, not a formal real-arithmetic proof.

The browser AC tolerance is `1e-6` per-unit on 100 MVA; the largest selected balance
residual is below `7e-7` per-unit. All selected thermal, angle, voltage and generator
excesses are zero within numerical precision. AC global optimality is unproved.

## Run the constructor on the original search

The complete search is optional when merely verifying the retained result:

```bash
OPENBLAS_NUM_THREADS=1 .venv/bin/python probe.py rhode_island
OPENBLAS_NUM_THREADS=1 .venv/bin/python probe.py delaware
OPENBLAS_NUM_THREADS=1 .venv/bin/python probe.py maryland dual
OPENBLAS_NUM_THREADS=1 .venv/bin/python reproduce_ac.py
```

These commands write fresh search and solver outputs into the ignored cache. The
search denominator and negative findings are preserved compactly in
`search-summary.json`; all-pair dumps are not tracked. Fresh optimization may
produce equivalent points with different low-order digits or timing metadata.
The website generator uses the retained numerical witnesses for deterministic
artifact reproduction and checks their manifest hashes.

The four tracked witness receipts omit the duplicate calculated flow listing from
the prototype's verification subsection. Their operating-point arrays and supplied
branch flows are unchanged. Each retains its prototype byte hash; the manifest and
generated browser data identify the compact published receipt's own byte hash.
The paired unity-PF receipt's solver label is corrected to the actually executed
PIPS algorithm 565. No numerical result was changed in this metadata correction.

## Numerical construction lesson

The initial exploration made sixteen AC optimization attempts: seven succeeded,
nine failed to converge. Five default midpoint starts, three original-source
starts and one start from the single-site optimum failed. Those failures were not
treated as infeasibility. Ordinary step control and source/DC warm starts produced
the retained successful points. `ac_probe.py` passes the OPF model's supplied initial
variable vector to PIPS because PYPOWER's default wrapper discards it. Equations,
limits and objective are unchanged. Solver convergence tolerances are distinct from
the independently measured nodal residuals shown in the evidence.

The constructor can be retained and applied to another compatible input case.
Transfer requires a fresh solve and verification; neither the numerical gain nor
the commercial value transfers automatically. The reusable asset is software and
verified operating knowledge. It confers no exclusive rights to public data,
existing generators, physical sites or electrical capacity.
