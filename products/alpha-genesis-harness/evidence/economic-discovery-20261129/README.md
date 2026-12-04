# Actual local discovery — November 29, 2026

**Engineering result: the corrected CSV path generated, checked, repaired and replayed three proposals. Economic result: OPEN.** No proposal established an actual economic asymmetry, accepted paid delivery, productive asset rights or earned-funded successor.

## Executed trials

| Frozen protocol | Actual requests | Observed result | Wall seconds | Child CPU seconds |
| --- | ---: | --- | ---: | ---: |
| JSON document, repair/v1 | 3 | Three rejected attempts; nested JSON text remained invalid | 379.088 | 2,234.993 |
| Canonical CSV dataset, repair/v2 | 3 | Two rejected attempts, then three structurally valid proposals | 269.921 | 1,583.008 |

The [failed JSON trial](json-protocol-failure.json) is bound to published source `9c4c083df9138be8f0228b97dfee1f56644fe24c`. The [CSV trial](csv-protocol-result.json) binds every bridge Python file and the public feed by SHA-256. Its discovery module is `53097f2c7bf148bc619185b54c22ed8451d446af3dc4a356e236d2f80692a8c2`. Both trials retained their original canonical workspaces privately. Public evidence contains only the reviewed public-feed responses, request accounting, source hashes and compact resource measurements; workspace authentication material is excluded.

Both replays returned identical results with **zero additional model requests**. The denominator is **six requests across two trials**, not just the successful final response. The model reported 15,773 input tokens and 3,667 output tokens in total. These are usage observations, not revenue or complete economic cost. Local configured provider charges were zero; acquisition, hardware, development, verification and opportunity costs remain unpriced. No realized profit is inferred.

The reviewed final working source also passed all **683 product Python tests** and **60 Node tests**. The Python total includes 17 focused economic tests. Independent assistant review checked closeout false positives, strict CSV parsing, frozen inputs, attempt accounting and replay. These checks are software evidence; hosted qualification, ordinary release review and real economic acceptance remain separate.

## Model and execution scope

The model was `bartowski/Qwen_Qwen3-4B-Instruct-2507-GGUF`, revision `ae44f08e1392f39c0e474af10c3ff8355c8b6688`, Q4_K_M weights SHA-256 `2fde00ce69dd4899c70d020845e2638353015bba0fdf161b3eb965f2bca4464e`. The downloaded llama.cpp b12242 archive matched SHA-256 `909eef25cd53e6601c8a07c866d8dbb2983e74177088d55182137a8fb8255d62`; individual server hashes are in the trial records. Retrieval used the existing pinned URLs and byte checks in `scripts/qualify_hosted_local.py`.

This was actual local CPU inference with six threads, context 8,192, maximum 2,048 output tokens per request and the existing explicit JSON schema mode. The same frozen public feed and model were used for both separately registered representation tests. This small model does not stand in for the strongest frontier model, and the trial compares usable representation and recovery, not scientific novelty or economic superiority.

To reproduce the canonical path, use the recorded source, a local schema-capable configuration with that pinned model, and a fresh private workspace:

```sh
python -m bridge.economic_discovery --workspace /absolute/private/discovery --config /absolute/private/config.json --feed examples/economic-discovery-feed.json --provider local --model local-discovery-model
```

Run the identical command again to check replay without dispatch. The existing `scripts/probe_local_workflows.py` also exercises discovery before its separate arithmetic policies. Different inference samples may produce different proposals; independent checks remain unchanged.

## What the proposals actually establish

The accepted CSV satisfies field, reference, row-count and distinct-name checks. Those checks do not establish useful invention or a fundable business. Assistant review against the supplied sources found:

- **Engineering:** a benchmark target and leaderboard, without an accepted beneficiary outcome, productive rights, payment mechanism or complete alternatives.
- **Quantum:** an obsolete target below 74,797.36 despite the feed’s newer reported 60,658.39082379929 comparator; official task-verifier access was also assumed without being established.
- **Geothermal:** no established eligible entrant, new frontier-enabled productive means, consenting beneficiary or captured funds.

**No candidate is admitted as the economic MVP.** This review is not an independent customer acceptance or financial attestation. The learned implementation lesson is narrow: use canonical structured data instead of asking a model to encode JSON inside a JSON text field; keep failed attempts and costs, and keep structural output separate from economic admission.
