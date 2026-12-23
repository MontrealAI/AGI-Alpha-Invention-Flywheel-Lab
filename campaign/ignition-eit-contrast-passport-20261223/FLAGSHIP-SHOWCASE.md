# FRONTIER Ω IGNITION — EIT Contrast Passport

## Inspected demonstration

**Strict flagship verdict: WITHHOLD.** The mission construction passed its registered beneficiary-consequence gate, but it did not beat the strongest direct or conventional alternatives and does not test an unseen physical beneficiary.

The construction converts partial electrical-impedance-tomography boundary measurements into one of four operator actions: `resistive_only`, `conductive_only`, `both`, or `refuse`. It uses common finite measurement coordinates, normalized voltage differences, pure-contrast fingerprints, a two-column non-negative least-squares fit, a calibrated presence threshold, and a calibrated residual refusal rule. It does not reconstruct or diagnose an image.

The construction and test were frozen before held-out inspection in [`REGISTRATION.json`](./REGISTRATION.json), against construction commit `82b0dec28de908fdfa7fee2f18c9d9444620e814`. Levels 1–4 were calibration; levels 5–7 were the registered prospective set: four phantoms at each level, 12 cases total. Acceptance required at least 10 issued actions and zero wrong issued actions.

## Exact result

| Method | Correct | Issued/refused | Exact verdict |
|---|---:|---:|---|
| Mission construction | 12/12 | 12/0 | Registered consequence **PASS** |
| Direct cosine nearest neighbour | 12/12 | 12/0 | Tie |
| Conventional kernel ridge | 12/12 | 12/0 | Tie |
| Released CUQI-DTU specialist reconstruction, reduced to presence | 12/12 | 12/0 | Tie |
| No-information always-`both` | 6/12 | 12/0 | Inferior |

The evaluator found 513 measurement coordinates finite in every registered case. The calibrated presence threshold was `0.21000000000000002`; the residual limit was `1.1`. The mission construction issued all 12 actions, refused none, and issued no wrong action. The full machine result is [`RESULT.json`](./RESULT.json), SHA-256 `f29c6a85c783b2b55a4bb298040892001d2efea57f85ac59b243d45a03cb4071` (30,948 bytes).

This is useful construction evidence: the narrow action can be obtained without a full reconstruction in this replay. It is not evidence that the construction is newly enabling. Three capable alternatives achieved the same 12/12 result.

## Sources and identity

- KTC2023 physical tank measurements and ground truths: Zenodo DOI `10.5281/zenodo.10986692`, CC BY 4.0.
- Measurement mirror: `alexdenker/ktc2023_conditional_diffusion` at `e08c24c286dfc2dd7773f746e97f3ddb59353c2b`.
- Released specialist-output mirror: `CUQI-DTU/KTC2023-CUQI8` at `a975dff689e35db0a72c1f82a5f9b954eb8c92f2`, Apache-2.0 repository code.
- Frozen [`SOURCE_MANIFEST.json`](./SOURCE_MANIFEST.json): 45 files, 1,176,718 bytes, manifest SHA-256 `66d19c5c368e5e9a81b0ce7c3e1e79cea49d82e0263f8a2e1dd5ffda2146b9b0`.

Every consumed byte matched its registered SHA-256. The historical mirror predates the corrected 2024 geometry package; the test uses only contrast-class presence, not geometry or reconstruction accuracy.

## Preserved failures and limits

The registered raw-file retriever did not complete in this execution environment and was interrupted after repeated no-progress waits. A first pinned Git clone then failed because the environment presented a self-signed certificate chain. Retrieval continued from the same public repositories with Git TLS verification disabled, after which every one of the 45 files was checked against the already-public registered SHA-256 manifest before evaluation. This is a reproducibility transport failure, not evidence of a source-identity mismatch; a clean environment must still exercise `fetch_sources.py` with normal TLS verification.

The held-out levels reuse the same four physical phantoms as calibration and mainly change measurement masking/degradation. Accordingly, the result does **not** establish generalization to new inclusions, a new measurement channel, reconstruction geometry, a clinical consequence, economic advantage, or use by an unseen beneficiary. No participant was contacted, no invitation was sent, nothing was deployed or merged, and no external announcement was made.

Recorded execution inputs were 1,176,718 bytes; evaluator wall time was 0.24457307100055914 seconds; compute was not separately billed in this execution. Complete costs remain unknown: physical apparatus and acquisition, calibration, specialist review, integration, false-action consequences, regulatory work, maintenance, and lifecycle cost.

## Reproduce

From a clean checkout of this branch:

```bash
cd campaign/ignition-eit-contrast-passport-20261223
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python fetch_sources.py
python evaluate.py
sha256sum RESULT.json
```

Expected summary:

```json
{"primary":{"verdict":"PASS","issued":12,"refused":0,"wrong_issued":0,"correct_issued":12},"comparators":{"nearest_neighbour":12,"ridge":12,"released_specialist":12,"always_both":6,"denominator":12,"strongest":"ridge"},"flagship":{"verdict":"WITHHOLD"}}
```

Wall time is not expected to reproduce exactly. Source hashes, 513 common measurements, actions, scores, and verdicts are.

## What remains / exact decision for Vincent

Independent public engineering has exhausted what this same-phantom replay can establish. A strict next milestone needs genuinely unseen physical phantoms or another beneficiary-relevant measurement operation, blinded before outcome inspection, with direct nearest-neighbour, kernel-ridge and released specialist baselines retained and complete acquisition/integration costs recorded.

That step requires at least an external laboratory/operator or private physical acquisition, and may require apparatus or a purchase. The exact decision is: **authorize and identify a rights-cleared independent EIT data owner/operator (or authorize a bounded acquisition budget and physical apparatus) for a blinded unseen-phantom test; otherwise close this EIT candidate as a useful tie and pivot the campaign.** Until that decision, flagship admission remains withheld.
