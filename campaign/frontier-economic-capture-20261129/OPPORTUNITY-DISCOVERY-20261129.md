# FRONTIER Ω — recognize what is worth inventing

**Current owner direction, November 29, 2026.** The economic MVP is an opportunity-discovery demonstration. It should reveal a compelling economic possibility through informed judgment and inspectable substance. Actual production, acceptance, payment, complete-cost accounting and earned-funded repetition are not prerequisites for this MVP. This direction supersedes the earlier use of commercial closeout as the MVP gate. Historical executions retain their original scope and results.

The ambition remains: **invent, own and operate what becomes valuable next.** An opportunity can deserve pursuit before all of its implications are measurable. A promising intermediate invention can open a direction we could not name in advance.

## The design principle

[OMNI](https://arxiv.org/html/2306.01711v3) uses foundation-model judgment to guide exploration toward interesting, learnable tasks. Its experiments concern reinforcement-learning curricula. Applying this idea to economic discovery is our adaptation.

The practical question is:

> Given what we have already learned and built, what newly feasible economic possibility is most worth making tangible next—and what would let an informed observer see why it matters?

Use contextual judgment, examples and corrections. Let an unexpected possibility displace the current favorite. Avoid reducing taste to a fixed weighted score or a mandatory sequence of commercial milestones.

[OMNI-EPIC](https://arxiv.org/html/2405.15568v3) provides a useful extension: retain successes and failures, and reassess interestingness after generating the actual environment. Here, inspect the invention or demonstration as well as the proposal. A compelling description can produce an ordinary artifact; a small experiment can reveal a consequential new direction.

The implementation change is deliberately modest: the existing discovery prompt and manual HARNESS brief receive this guidance and optional curated exploration memory. It is not a reproduction of OMNI's reinforcement-learning algorithm, an automatic internet researcher, or evidence that model enthusiasm predicts commercial success.

## Current opportunity judgment

**Lead engineering opportunity: make valuable installed infrastructure adaptable to successive generations of AI hardware.**

The first concrete direction is a cooling adaptation engine. It would take an existing physical interface and operating envelope, a changed chip layout or heat distribution, and produce the connecting cooling design. The immediate economic insight is preserving or expanding the useful capacity of already-built infrastructure while the valuable computational hardware changes.

The prospective retained asset is the machinery that generates those adaptations: original design code, interface knowledge, admissible geometry families, manufacturing constraints and evaluated designs. A particular cooling component is one output. Successive hardware changes create further design problems for the retained machinery.

The most legible demonstration would show a changed requirement, a generated physical adaptation and the useful possibility that adaptation opens. Show the geometry and the behavior actually computed, then inspect what happens when the requirement changes again. The point is to reveal the productive opportunity; this is not a compulsory multistage certification protocol.

### Why this direction is timely

[NVIDIA's June 2026 account](https://blogs.nvidia.com/blog/liquid-cooling-ai-factories/) describes warm-water cooling at up to 45°C. [Lenovo's current implementation](https://lenovopress.lenovo.com/lp2527-lenovo-nvidia-vera-rubin-nvl72) specifies a rack envelope up to 227 kW and a roughly 96% liquid / 4% air heat split. These are concrete examples of changing infrastructure requirements, not inputs for an invented financial return.

[Ansys already demonstrates AI cold-plate generation](https://ansys.synopsys.com/blog/optimize-gpu-cold-plates-geomai). The worthwhile question is which useful adaptation or capacity constraint we can address, and what the resulting productive capability enables. A generic generator and an attractive rendering would be weak grounds for flagship selection.

No cooling design, thermal gain or throughput gain is claimed from the earlier IFC placement work. The cooling direction is a research-grounded opportunity judgment made in this conversation; its physical demonstrator has not been constructed here.

### Keep strong alternatives alive

| Direction | Economic possibility | Retained productive asset | Current judgment |
| --- | --- | --- | --- |
| Adaptive cooling and infrastructure | Keep installed facilities useful as compute hardware changes | Adaptation engine, design families, interface and performance knowledge | Lead physical demonstration: tangible, legible and naturally repeated across hardware generations |
| Software regeneration | Preserve valuable behavior while changing the resources or architecture required to provide it | Behavior models, transformation and repair procedures, reusable verification knowledge | Strong challenger: fresh external evidence and accessible software artifacts |
| Algorithm invention for repeated operations | Improve a consequential operation that is executed many times | Problem formulations, evaluators, algorithms and knowledge of where each works | Promising enabling capability; a generic search wrapper would be ordinary |

[Anthropic's November 25 migration account](https://www.anthropic.com/research/migrating-api-to-rust) reports about 70% less CPU per request and 20% lower median first-token latency after its API migration. That result motivates the software challenger; it is not a result achieved by FRONTIER Ω. [AlphaEvolve's availability](https://cloud.google.com/blog/products/ai-machine-learning/alphaevolve-is-available-for-everyone) supplies a capable alternative for algorithm search. Our opportunity judgments should account for tools that already exist.

These are directions, not a closed catalogue. A more compelling possibility should win when it appears.

## What the earlier engineering result contributes

The [IFC placement exercise](engineering/README.md) produced a useful component and successful finite tests. A conventional CadQuery route also solved the base placement. More variations on that task would not, by themselves, reveal an exceptional economic opportunity.

Retain the code and the lesson. Its value as an intermediate capability can differ from its value as a flagship. The corrected exploration memory preserves both facts.

## Use the existing discovery path

The [current public observations](../../products/alpha-genesis-harness/examples/economic-opportunity-feed.json) and [curated exploration memory](../../products/alpha-genesis-harness/examples/economic-exploration-memory.md) are ready for the existing HARNESS. They contain actual reviewed source summaries and clearly identified judgments. They are not a recorded autonomous discovery run.

For a direct review, open [economic-opportunity-project.json](../../products/alpha-genesis-harness/examples/economic-opportunity-project.json) with the existing application's **Open** button. The three opportunity cards contain the current assessment, productive assets, possible successors and source references. This project was prepared through the existing manual response-import path in the current conversation.

From `products/alpha-genesis-harness`, with an already configured local model:

```bash
python -m bridge.economic_discovery \
  --workspace /absolute/private/omega \
  --config /absolute/private/config.json \
  --feed examples/economic-opportunity-feed.json \
  --exploration-memory examples/economic-exploration-memory.md \
  --provider local --model YOUR_INSTALLED_MODEL
```

The manual application uses its existing model-brief and response-import path. An optional `explorationMemory` string on the project carries the same curated guidance. Prior opportunities and retained capabilities provide additional context. The resulting model proposal is available for informed review without a paid order or commercial closeout.

Financial and operational assertions retain their ordinary meanings. If a later claim concerns actual revenue or profit, use its real evidence. Such evidence is not the admission ticket for recognizing an economic opportunity.

## Implemented and checked

The existing discovery and manual-brief paths now carry interestingness guidance and exploration memory. The existing English/French opportunity cards expose why a possibility matters, the productive asset and what it could open next. This source change passed 13 discovery tests, 62 Node application tests, JavaScript syntax checking and the three-opportunity project's export/reimport check. The five-source feed and memory occupy 6,640 bytes within the existing 16,000-byte batch context. No new model inference trial was conducted for this prompt revision.

A visual browser check was attempted but could not launch: the Playwright browser binary is absent, and the system Chromium launcher points to a missing executable. No rendered-browser success is claimed. The programmatic import and application tests above completed successfully.

## Français

Le MVP économique doit rendre une possibilité économique convaincante perceptible. Le jugement, les exemples et les découvertes antérieures guident l'exploration. La production réelle, l'acceptation d'un client, le paiement et un audit complet des coûts ne sont pas des préalables à cette démonstration.

La piste d'ingénierie retenue pour l'investigation est l'adaptation des infrastructures existantes aux nouvelles générations de matériel d'IA. Un moteur capable de produire les adaptations thermiques utiles pourrait conserver de la valeur au-delà d'un composant particulier. La régénération logicielle demeure une autre piste sérieuse. Une meilleure découverte peut remplacer l'une ou l'autre.

Conserver les inventions utiles, les échecs instructifs et les jugements qui orientent la prochaine exploration. Examiner ce que la démonstration rend réellement possible. Faire évoluer le moteur avec ce qui a été appris.
