# Registered source failure

The first prospective protocol did not execute.

On 2026-12-09, after registration, the public source returned HTTP 404 for the first frozen path:

`00h/maryland_model.json`

The pinned revision's root inventory exposes only `04h/` and `16h/`. The assumed `00h`, `08h`, `12h` and `20h` directories are absent. No hours were silently substituted and no primary outcome was computed.

Evidence:

- revision: `2d770f48cb79cd8e5eae662a780edcb3ecec6c14`
- root inventory endpoint: https://huggingface.co/api/datasets/microsoft/GridSFM_US_power_grid/tree/2d770f48cb79cd8e5eae662a780edcb3ecec6c14?recursive=false&expand=false
- registered source paths: [REGISTRATION.json](REGISTRATION.json)

Verdict for the first registered protocol: **NOT EXECUTED — SOURCE SET ABSENT**.

This is a protocol-design failure, not evidence for or against the connection construction. The independent successor uses only the two source snapshots that actually exist and prospectively tests a previously uninspected consequence: exhaustive single-contingency robustness.
