# 🌌♾️ FRONTIER Ω — Economic capture campaign

**Anticipate. Capture. Compound.** This is an executable integrated qualification candidate, not the achieved economic MVP. The [registered contract](ECONOMIC-CAPTURE-PROTOCOL.md) is the controlling test.

## Success means new economic power

The owner’s success metric is how much new economic power the machine creates, controls and compounds. Completion therefore needs an actual accepted useful outcome, rights to operate its productive means, positive realized surplus after complete costs and obligations, and a distinct successor enabled by the retained means and earned funds. A model proposal, passed test, prize pool or signature does not by itself establish that result.

The closeout reports the quantities separately: complete-cost net across both deliveries, surplus after declared restrictions and obligations, earned investment in the successor, and the distinct controlled artifact hashes. It assigns no speculative asset valuation. The investment already appears in successor costs and is not deducted again. These are reviewer-attested two-delivery quantities; they are not a reconstructed current bank balance, proof of exclusive intellectual property, or a forecast of future earning power.

## Run the actual machinery

The existing HARNESS WorkflowService supplies model calls, bounded tools, checked construction, private checkpoint recovery, the authenticated capability store and real successor inheritance. The campaign module orchestrates multiple opportunity tests, then fresh and inherited successor runs with identical S2 specifications except for the inherited capability. It evaluates both against cases outside the construction prompt and runs the same retained program as a strong ordinary reuse control. It also runs the registered incumbent instruments against those cases. The proof_to_market planner supplies the existing non-transactional cost and participation assessment. There is no second ledger.

1. On the local workstation, use the existing [local model configuration](MODEL-CONNECTIONS.md). Set connector `local_only: true` and use an installed model; no paid API.
2. From the source product directory, prepare a private JSON campaign (schema in `bridge/economic_capture.py`; executable authored fixture example in `tests/test_economic_capture.py`). Start with at least three actual Atlas leads: record exact source/version/date and source-byte SHA-256, beneficiary outcome, missing means, strongest incumbent, two distinct objectives with development and separate held-out cases, independent reference instruments, and complete cost/market plan. Actual closeout requires the source bytes and currency frozen here; missing source bytes cannot be supplied later as though they had been registered. The operator supplies cases; numerical test success is not independently accepted commercial delivery. Equivalent numerical spellings, including `1`/`1.0` and `0`/`-0.0`, cannot create a fresh held-out case.
3. Register before dispatch:

```sh
python -m bridge.economic_capture register --workspace /absolute/private/omega --config /absolute/private/config.json --manifest /absolute/private/campaign.json
python -m bridge.economic_capture run --workspace /absolute/private/omega --config /absolute/private/config.json --campaign PRINTED_SHA256
```

The CLI uses the same bounded local model service. The workflow IDs are derived from the manifest hash and arm identity. Rerun the same command to inspect or continue ready states without resending already completed requests. Paused/interrupted requests require the explicit `--resume-interrupted` flag; uncertainty about previously consumed compute is retained in the canonical journal. Receipt and manifest remain under the private workspace; no publishing or payment occurs. Do not place private case data or provider configuration in Git.

The receipt carries the graph edges from source claim to S1, S1 to inherited S2 and fresh-to-inherited comparison, actual checked artifacts and request cost evidence. It reports ties and held-out failures without promotion. Incumbent programs and frozen cases supplied by the operator do not prove the best complete alternative has been tested. Source metadata and declared evidence digests are hypotheses until the underlying bytes and claims have been checked. Model calls are not complete economic costs; unknowns remain unknown.

## Qualification

```sh
python -m unittest discover -s tests -p 'test_economic*.py' -v
```

The existing product CI discovers these tests. They exercise the canonical service using explicitly authored fixtures, not live model inference. Neither passing CI nor a fixture transaction closes this campaign. The missing economic gate requires real voluntarily accepted delivery, productive asset rights, independently verified settled funds and complete costs, then earned-funded expansion and fresh successor advantage under matched alternatives. Use the existing native enterprise boundary and independent real-world commercial evidence; do not manufacture settlement in a JSON file. No current flagship or self-sustaining enterprise claim is made.

## Close the real economic cycle, not the simulated one

The separate `bridge.economic_closeout` command replays completed canonical private runs without new inference dispatch. It authenticates an independently owner-pinned Ed25519 reviewer's detached signature, binds exact private source bytes and the current technical receipt, and computes actual complete-cost net proceeds and earned-funded investment in minor units. It requires two distinct accepted activities, genuine settlement IDs, retained artifact bytes and explicit matched complete alternatives before and after the enabling advance. The first outcome must cross an independently documented beneficiary budget/deadline threshold that the strongest pre-advance route could not meet. The second must fail the without-earned-funds counterfactual and have material advantage over any feasible alternative. Unknowns, mismatches, unearned funds, simulated and authored fixture records cannot qualify.

```sh
python -m bridge.economic_closeout --workspace /absolute/private/omega --config /absolute/private/config.json --campaign PRINTED_SHA256 --packet /absolute/private/attestation.json --signature /absolute/private/reviewer.sig --reviewer-key /absolute/private/reviewer.raw --trusted-key-sha256 OWNER_APPROVED_SHA256 --evidence-dir /absolute/private/evidence
```

The packet shape and source roles are illustrated by the **test-only** fixture in `tests/test_economic_closeout.py`; never use fixture data, test keys or test labels in a real campaign. The reviewer must independently authenticate the real contract, precommitted acceptance conditions, rights, settlement and comparable whole-work costs, actual evidence of live inference, and actual earned-funding causality. A signature establishes the reviewer's attestation, not the underlying truth by itself. The owner must establish the reviewer's independence separately and pin the raw 32-byte Ed25519 public key fingerprint via an independent channel. The command grants no transactions or deployment authority and does not replace the native enterprise ledger. Private records stay off GitHub. Prior technical receipts must be regenerated in read-only mode on the same authenticated workspace to bind the additional successor and inference fields.

Calling the internal `assess()` arithmetic helper directly always leaves the result open; only `review()` can report a verified reviewer signature. For actual evidence, the advance record must match the campaign’s frozen source hash and publication date, and the closeout currency must match the frozen commercial plan. The reviewer must reconcile opening funds, outside funding, other uses of earnings and protected obligations against authoritative records. A small transfer labelled “earned” does not establish causality. Budgets, deadlines, complete comparisons and materiality must be checked against the original agreed records, not invented at closeout.

No genuine reviewer, buyer, settlement or earned-funded successor was supplied in this engineering increment. The actual MVP remains OPEN even if the authored closeout tests pass.

## Model-led economic discovery from real public signals

The new `bridge.economic_discovery` command uses the same actual local HARNESS model route and persisted workspace to propose distinct economic arrangements from reviewed public observations. Start from the included [public feed](../examples/economic-discovery-feed.json), or prepare a new reviewed feed from the existing Atlas/watch observations. The feed is frozen in the canonical workflow specification; this is not automatic Internet discovery or proof of source truth. The model's proposed beneficiary, missing means, strongest alternative, falsifiable test, capture mechanism and successor are parsed against the supplied source identities. Proposals still require independent test registration; they cannot qualify commerce, access private sources, or execute transactions.

```sh
python -m bridge.economic_discovery --workspace /absolute/private/omega --config /absolute/private/config.json --feed examples/economic-discovery-feed.json --provider local --model YOUR_INSTALLED_MODEL
```

The repair protocol allows up to three one-call attempts on the same frozen feed and model route. It uses the existing `write_dataset` tool to produce `opportunities.csv` with fixed columns, ordinary string cells and pipe-separated source IDs. The tool handles CSV quoting; the parser independently rejects wrong headers, row widths, references and incomplete proposals. If a completed response fails those conditions, a new canonical attempt receives that error and a bounded excerpt for repair. Earlier attempts remain unchanged, and the result retains every request and its cost uncertainty. A rerun replays completed attempts without sending them again. Paused or uncertain requests stop dispatch; `--resume-interrupted` does not guarantee recovery after the one-call allowance has been consumed. In particular, a truncated outer action response can stop at the adapter before proposal repair. The status `HYPOTHESES_READY_FOR_INDEPENDENT_TEST_REGISTRATION` establishes only the proposal format and source-ID references; `economic_mvp` remains `OPEN`.

### Executed local discovery, November 29

The [actual local trial](../evidence/economic-discovery-20261129/README.md) used the pinned Qwen3-4B model and llama.cpp server on CPU. The first JSON-document protocol failed after all three requests because its nested text encoding was invalid. The separately frozen CSV protocol retained two rejected attempts, then produced three structurally valid proposals on its third request. Both replays sent zero additional model requests. All six requests remain in the evidence; their complete economic resource costs remain unknown.

This qualifies the observed generation, rejection, repair and replay path. Review of the resulting ideas found no admitted economic demonstration: the proposals did not establish an accepted delivery, productive rights, a valid value-capture arrangement or earned-funded successor; the quantum proposal also used an obsolete weaker comparison. A small-model engineering trial is not evidence of frontier-model discovery quality or actual commercial success.

The quantum comparison must use current strong alternatives. [QArena's November 17 recomputation](https://qarena.ai/b/invsqrt/leaderboard) reported 74,797.4 resource units versus the reference’s 2,076,774. A [public circuit manifest retrieved November 29](https://www.kaggle.com/api/v1/datasets/download/manwithacat/vqcc-apache-public-circuits/manifest.csv) reports a stronger 60,658.39082379929 at 37 qubits; it has not been independently rerun here. The [selection record](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/blob/9c4c083df9138be8f0228b97dfee1f56644fe24c/campaign/frontier-economic-capture-20261129/REAL-ASYMMETRY.md) preserves both observations and their distinct scopes. Neither is MONTREAL.AI’s captured value, the current private leaderboard or a commercial result. A new complete circuit needs actual verification, rights and a real beneficiary arrangement before economic qualification.
