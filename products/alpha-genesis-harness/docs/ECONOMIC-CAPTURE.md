# 🌌♾️ FRONTIER Ω — Economic capture campaign

**Anticipate. Capture. Compound.** The current PR #630 MVP demonstrates a
compelling economic opportunity through working productive artifacts and a
meaningful successor. Open the [Asset Factory](../app/asset-factory.html) and
read the [opportunity thesis](../../../campaign/frontier-economic-capture-20261129/OPPORTUNITY-MVP.md).

The default three orders contain 4, 6 and 8 units. Raising illustrative assembly
capacity from 120 to 240 minutes/day changes last completion from day 5 to day 3
and on-time orders from 0/3 to 3/3. Both plans retain 44.1762816 m² of material,
432 assembly minutes and 254.1866667 cutting minutes. These are computed
scenarios, not measured competitive or commercial gains.

Continue discovery with [the source-grounded opportunity project](../examples/economic-opportunity-project.json)
using the HARNESS **Open** button. Its earlier cooling/infrastructure,
software-regeneration and algorithm directions remain exploration memory in the
[preserved assessment](../../../campaign/frontier-economic-capture-20261129/OPPORTUNITY-DISCOVERY-20261129.md).
They are assisted research judgments; Asset Factory is the current implemented
opportunity. The discovery and curated-memory paths below remain available.

## Current scope — clarified November 29

Informed judgment and taste select an opportunity worth building. The current
demonstration connects enclosure design and estimation to a shop planner that
uses the same manufacturing recipes. Actual production, customer acceptance,
payment and complete-cost accounts are later commercial validation, not current
MVP prerequisites. Its implementation and execution evidence determine what
works; prospective value and capture remain explicitly identified judgments.
Keep useful stepping stones, learn from surprising failures, and reconsider the
favorite after inspecting its output. A fixed ROI score is not required to
recognize an opportunity.

[OMNI](https://arxiv.org/html/2306.01711v3) informs the preference for an
interestingly different successor over cosmetic variants. This application
does not reproduce OMNI's RL curriculum or establish a learned autonomous
inventor. The [registered contract](ECONOMIC-CAPTURE-PROTOCOL.md) below continues
to govern the separate commercial-cycle qualification. Its financial checks,
historical outcomes, permissions and normal merge/release gates are unchanged.

## Success means new economic power

The owner’s success metric is how much new economic power the machine creates,
controls and compounds. The opportunity MVP makes its productive asset, useful
application, prospective capture and capability reuse concrete. Qualification
of a **realized commercial cycle** separately requires an accepted useful
outcome, operating rights, positive realized surplus after complete costs and
obligations, and a distinct successor enabled by retained means and earned funds.
A model proposal, passed test, prize pool or signature does not establish those
realized returns.

The existing [registered commercial experiment](ECONOMIC-CAPTURE-PROTOCOL.md) and closeout remain available for their narrower claims about actual operating results. They do not determine which opportunity deserves pursuit. Its closeout quantities concern reviewer-attested deliveries and earnings; they are not a speculative asset valuation or a forecast of future earning power.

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

## Canonical campaign and commercial-cycle qualification

```sh
python -m unittest discover -s tests -p 'test_economic*.py' -v
```

The existing product CI discovers these tests. They exercise the canonical service using explicitly authored fixtures, not live model inference. Passing tests establishes tested software behavior; opportunity quality is a separate informed judgment. Commercial-cycle qualification still requires its registered actual-delivery, rights, settlement, complete-cost and earned-funded successor evidence. The existing native enterprise boundary remains unchanged, and fixture records cannot establish realized returns. This separate closeout does not gate opportunity selection.

## Separate qualification of an actual economic cycle

The separate `bridge.economic_closeout` command replays completed canonical private runs without new inference dispatch. It authenticates an independently owner-pinned Ed25519 reviewer's detached signature, binds exact private source bytes and the current technical receipt, and computes actual complete-cost net proceeds and earned-funded investment in minor units. It requires two distinct accepted activities, genuine settlement IDs, retained artifact bytes and explicit matched complete alternatives before and after the enabling advance. The first outcome must cross an independently documented beneficiary budget/deadline threshold that the strongest pre-advance route could not meet. The second must fail the without-earned-funds counterfactual and have material advantage over any feasible alternative. Unknowns, mismatches, unearned funds, simulated and authored fixture records cannot qualify.

```sh
python -m bridge.economic_closeout --workspace /absolute/private/omega --config /absolute/private/config.json --campaign PRINTED_SHA256 --packet /absolute/private/attestation.json --signature /absolute/private/reviewer.sig --reviewer-key /absolute/private/reviewer.raw --trusted-key-sha256 OWNER_APPROVED_SHA256 --evidence-dir /absolute/private/evidence
```

The packet shape and source roles are illustrated by the **test-only** fixture in `tests/test_economic_closeout.py`; never use fixture data, test keys or test labels in a real campaign. The reviewer must independently authenticate the real contract, precommitted acceptance conditions, rights, settlement and comparable whole-work costs, actual evidence of live inference, and actual earned-funding causality. A signature establishes the reviewer's attestation, not the underlying truth by itself. The owner must establish the reviewer's independence separately and pin the raw 32-byte Ed25519 public key fingerprint via an independent channel. The command grants no transactions or deployment authority and does not replace the native enterprise ledger. Private records stay off GitHub. Prior technical receipts must be regenerated in read-only mode on the same authenticated workspace to bind the additional successor and inference fields.

Calling the internal `assess()` arithmetic helper directly always leaves the result open; only `review()` can report a verified reviewer signature. For actual evidence, the advance record must match the campaign’s frozen source hash and publication date, and the closeout currency must match the frozen commercial plan. The reviewer must reconcile opening funds, outside funding, other uses of earnings and protected obligations against authoritative records. A small transfer labelled “earned” does not establish causality. Budgets, deadlines, complete comparisons and materiality must be checked against the original agreed records, not invented at closeout.

No genuine reviewer, buyer, settlement or earned-funded successor was supplied
in that engineering increment. **Commercial-cycle qualification remains OPEN**
even if authored closeout tests pass. That financial status does not determine
the separately scoped opportunity MVP.

## Model-led economic discovery from real public signals

The `bridge.economic_discovery` command uses the same actual local HARNESS model route and persisted workspace to propose distinct economic arrangements from reviewed public observations. Start from the [current opportunity feed](../examples/economic-opportunity-feed.json), or prepare a new reviewed feed from the existing Atlas/watch observations. The feed is frozen in the canonical workflow specification; this is not automatic Internet discovery or proof of source truth. The model's proposed beneficiary, missing means, alternative, demonstration, capture mechanism and future possibility are parsed against the supplied source identities. The resulting opportunities can be examined and selected through informed judgment. Proposing one does not execute a transaction or establish an actual earning.

The discovery objective now uses OMNI-inspired interestingness guidance. Optional plain UTF-8 [exploration memory](../examples/economic-exploration-memory.md) carries prior attempts, useful capabilities and qualitative judgments. It is fallible context, not a fixed catalogue or independent source evidence. Feed and memory share the existing 16,000-byte batch-context envelope. Memory is bound into run identity, retained through repairs and identified by its exact UTF-8 SHA-256. Changing it creates a new run identity. The same new inputs replay without another completed dispatch. Historical persisted runs remain unchanged.

```sh
python -m bridge.economic_discovery --workspace /absolute/private/omega --config /absolute/private/config.json --feed examples/economic-opportunity-feed.json --exploration-memory examples/economic-exploration-memory.md --provider local --model YOUR_INSTALLED_MODEL
```

The repair protocol allows up to three one-call attempts on the same frozen feed and model route. It uses the existing `write_dataset` tool to produce `opportunities.csv` with fixed columns, ordinary string cells and pipe-separated source IDs. The tool handles CSV quoting; the parser independently rejects wrong headers, row widths, references and incomplete proposals. If a completed response fails those conditions, a new canonical attempt receives that error and a bounded excerpt for repair. Earlier attempts remain unchanged, and the result retains every request and its cost uncertainty. A rerun replays completed attempts without sending them again. Paused or uncertain requests stop dispatch; `--resume-interrupted` does not guarantee recovery after the one-call allowance has been consumed. In particular, a truncated outer action response can stop at the adapter before proposal repair. The compatibility status `HYPOTHESES_READY_FOR_INDEPENDENT_TEST_REGISTRATION` establishes proposal format and source-ID references. The legacy `economic_mvp: OPEN` field means this command establishes no actual commercial closeout; it does not reject the opportunity's promise or implement the current subjective MVP judgment.

The browser's existing manual brief also receives curated `explorationMemory`, prior opportunities and retained capability summaries. Imported opportunities may include `interestingness`, `productiveAsset` and `successor`, which appear on English/French cards. Their factual evidence status remains separate. This is prompt- and context-based guidance, not reproduced OMNI reinforcement learning or measured autonomous improvement in taste.

### Executed local discovery, November 29

The [actual local trial](../evidence/economic-discovery-20261129/README.md) used the pinned Qwen3-4B model and llama.cpp server on CPU. The first JSON-document protocol failed after all three requests because its nested text encoding was invalid. The separately frozen CSV protocol retained two rejected attempts, then produced three structurally valid proposals on its third request. Both replays sent zero additional model requests. All six requests remain in the evidence; their complete economic resource costs remain unknown.

This qualifies the observed generation, rejection, repair and replay path. Under the then-registered commercial contract, the ideas did not establish accepted delivery or earned-funded expansion; the quantum proposal also used an obsolete weaker comparison. That historical verdict is preserved. The owner’s subsequent clarification allows informed opportunity judgment before commercial evidence. The earlier trial does not establish the quality of the new discovery guidance, the current Asset Factory implementation or actual commercial success.

The quantum comparison must use current strong alternatives. [QArena's November 17 recomputation](https://qarena.ai/b/invsqrt/leaderboard) reported 74,797.4 resource units versus the reference’s 2,076,774. A [public circuit manifest retrieved November 29](https://www.kaggle.com/api/v1/datasets/download/manwithacat/vqcc-apache-public-circuits/manifest.csv) reports a stronger 60,658.39082379929 at 37 qubits; it has not been independently rerun here. The [selection record](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/blob/9c4c083df9138be8f0228b97dfee1f56644fe24c/campaign/frontier-economic-capture-20261129/REAL-ASYMMETRY.md) preserves both observations and their distinct scopes. Neither is MONTREAL.AI’s captured value, the current private leaderboard or a commercial result. A new complete circuit needs actual verification, rights and a real beneficiary arrangement before commercial-cycle qualification.

## Portée actuelle en français

Le MVP de la PR #630 doit rendre une **occasion économique convaincante** grâce
à des fonctions exécutables, un actif conservable et un successeur qui réutilise
cet actif. Le jugement et le goût orientent la sélection. La production réelle,
l'acceptation, les paiements et les coûts complets relèvent de la validation
commerciale ultérieure. La qualification du cycle commercial reste distincte
et ses contrôles financiers demeurent inchangés. Ouvrir
[Asset Factory](../app/asset-factory.html) et consulter la
[thèse bilingue](../../../campaign/frontier-economic-capture-20261129/OPPORTUNITY-MVP.md).

Dans le scénario illustratif de 4, 6 et 8 unités, passer de 120 à 240 minutes
d'assemblage par jour déplace le dernier achèvement du jour 5 au jour 3 et les
commandes à l'heure de 0/3 à 3/3. Les mêmes quantités et durées de travail sont
conservées. Les pistes antérieures demeurent disponibles dans la mémoire
d'exploration; aucun résultat thermique n'est déduit de ce logiciel.
