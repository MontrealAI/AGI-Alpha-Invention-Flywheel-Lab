# Engineering qualification: a useful instrument, flagship not admitted

**Decision, 2026-11-29: the physical-engineering candidate has not earned economic
flagship status.** The first executable public-spec probe produced a working IFC
placement instrument. Strong conventional methods meet its tested scope. No
beneficiary acceptance, newly attainable complete economic outcome, measured
full-cost surplus or earned-funded successor has been established.

The [prospective protocol](PROTOCOL.md) was published at
[`e13b1c0`](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/commit/e13b1c0b6b26f36ec6d920394fcc094daf516331)
before the recorded executions. [Machine-readable evidence](RESULT.json) retains
source and artifact hashes, attempt counts, measured command costs and unknowns.

## The actual work completed

An [open public IfcOpenShell request](https://github.com/IfcOpenShell/IfcOpenShell/issues/10013)
asks for headless component placement from several reference surfaces. Its
cabinet example calls for wall alignment, 100 mm elevation above a floor and a
2 mm gap from a neighbour. This is a real requested function; the requester has
not commissioned or accepted our work. The test boxes and additional coordinates
are explicitly authored fixtures, not a supplied customer building.

The retained [Python instrument](placement.py) uses established rigid registration
and linear algebra. It solves named oriented-plane mates, returns a 4x4 rigid
transform and diagnoses insufficient or conflicting constraints. It supports
metre/millimetre inputs, arbitrary component origins and world orientations. It
returns no usable transform for rejected or ambiguous placements.

The [IFC operation](ifc_probe.py) applies the result with native IfcOpenShell,
exports and reopens actual IFC4 files, and checks their geometry and identity.
Native triangle-BVH interference checking is separate from mate satisfaction.
An interfering obstacle is detected without changing the specified placement.

### Observed results

| Operation | Result |
| --- | --- |
| Independently constructed, frozen software cases | **57/57 passed**, first execution; includes 24 frame changes and 17 rejected invalid inputs |
| Native IFC export/reopen and geometry checks | **24/24 passed**, across metre and millimetre models |
| Actual exported floor clearance | **0.100 m** in both files |
| Actual exported neighbour gap | **0.002 m** in both files |
| Actual exported rear wall gap | **0.000 m** in both files |
| Local vertices, topology, representation and GlobalIds | Preserved in the tested exports |
| Deliberate interfering obstacle | Detected in both unit systems |
| Independent existing CadQuery assembly solver | Solved the same base placement; maximum matrix-entry difference **3.42e-18** or less |
| Accepted paid delivery / complete-cost surplus / economic successor | **Not established** |

Download the actual authored examples: [metre IFC](outputs/cabinet-m.ifc),
[millimetre IFC](outputs/cabinet-mm.ifc). The [IFC receipt](outputs/ifc-result.json),
[independent case summary](verification-summary.json), and
[CadQuery control](cadquery-result.json) make the scope checkable. The two IFC
files represent the same physical arrangement. Reruns can have different file
hashes because IFC headers and the example project identifier are regenerated.
Hashes in the receipts identify the precise observed files, not a promise of
byte-identical export on every installation.

The original source/evidence hashes and attempt counts in RESULT.json describe
commit `b55fb95ac94ba77cf0d9e6040273ae61f11450ca`, now explicitly pinned there.
Subsequent independent review reproduced all 57 cases and the CadQuery result,
then corrected the control command's exit status: a returned `conflict` now
exits nonzero. A further real CadQuery run passed with the corrected entry point;
injected solved/conflict results separately verified its exit behavior. These
are two additional conventional solver invocations, not additional beneficiary
outcomes. The original execution records remain unchanged; the compact
`post_review` record identifies the changed source and subsequent observations.

## What the comparison means

The complete ordinary route is executable. This removes the basis for claiming
that this scoped placement outcome requires a new frontier capability. The
instrument may still be useful and an integration service could be commercially
viable; neither its commercial value nor its complete cost was measured here.
An ordinary technical tie does not prove an otherwise useful business unprofitable.

The public request is broader than this implementation. Arbitrary constraint
primitives, automatic mounting-face extraction, persistent dependency graphs,
arbitrary customer IFC models and professional acceptance are unqualified.
`conflict` means the computed conventional candidate exceeds tolerance; it is
not a proof that every possible pose violates those tolerances. The authored
rank/tolerance policy is disclosed in the diagnostics. Frame and unit variants
are robustness tests, not a distinct economic successor.

This was assisted construction using included coding tools, followed by actual
local CPU execution. It did not run through the released HARNESS arithmetic DSL
and does not establish autonomous engineering, a PLE benchmark score or a human
productivity advantage. No customer records, private drawings, model keys,
outreach, paid model invocation, contest submission or settlement were involved.
No exclusive intellectual-property protection or secured commercial right is
claimed for the generic methods or third-party dependencies.

## Review and failures retained

A separate reviewer froze the 57 cases before inspecting the solver. All passed.
The initial IFC execution failed because the default BREP tree does not support
clash queries. The documented triangle-BVH backend corrected that integration.
The second execution passed, after which review identified two narrow test-claim
gaps: topology was not included in the geometry check, and the non-mutation check
compared solver outputs rather than the actual IFC state. Both checks were
strengthened; the third execution passed all 24 checks. The final review found
no remaining defect in the registered finite scope. It is an assistant code
review, not an independent customer or financial attestation.

All three measured IFC command attempts are retained in RESULT.json. The final
complete command took about **0.44 seconds wall / 1.26 seconds CPU** on this host.
The recorded CadQuery command took about **2.16 seconds wall**, including import;
its solver itself took about **0.044 seconds** on that invocation. These are
resource observations with different boundaries, not an end-to-end productivity
comparison. Research, implementation, review, assistant inference, hardware,
acquisition and other economic costs remain unmeasured. No profit or zero-cost
claim follows from included execution.

## Reproduce the finite technical probe

Use Python 3.12 on Linux and an isolated environment. From this directory:

```bash
python3 -m venv /tmp/frontier-engineering-env
/tmp/frontier-engineering-env/bin/pip install -r requirements.txt
/tmp/frontier-engineering-env/bin/python verify_placement.py --freeze /tmp/fresh-plane-cases.json
/tmp/frontier-engineering-env/bin/python verify_placement.py --cases /tmp/fresh-plane-cases.json --output /tmp/fresh-plane-result.json
/tmp/frontier-engineering-env/bin/python cadquery_control.py
/tmp/frontier-engineering-env/bin/python ifc_probe.py --output /tmp/fresh-ifc-probe
```

Choose new output paths for each execution. The frozen generator should reproduce
case SHA-256 `873907e530699acfbf14950ab32e595222ace1cde46d8841f1df5aef81331896`.
No external model or credentials are required. To use `solve(spec)` directly,
follow the JSON contract in PROTOCOL.md; the checker generates complete examples.
Source/target normals face opposite directions at an accepted mate, and offsets
are measured along the target normal. Applying the result and checking collisions
remain separate operations.

## The next admission test

Engineering remains an investigation direction, with this instrument available
for reuse. Its next flagship claim requires a real project-level outcome whose
beneficiary specifies acceptance, economic value and relevant resource limits.
Use strong conventional engineering and current direct-agent alternatives with
the same construction latitude, and measure complete costs. Then establish
actual acceptance and capture, retain usable rights, and attempt a distinct
successor with matched controls. No price or beneficiary budget is invented here.

The official PLE data-hall quantity-takeoff task is a concrete next benchmark
option once its drawings and inputs are lawfully available. It is not a buyer.
The [official dataset](https://huggingface.co/datasets/google/physical-engineerings-last-exam)
requires authorized access. The [pinned official kit](https://github.com/google-research/ple/tree/5cf736f8b6e6f28eea71cae52de0c3bedaa88fa2)
supports eleven models; its local sponsored-model proxy can incur charges on
the participant's cloud project. Neither access nor billing was initiated here.

The result does not warrant merging PR #630 as a completed economic MVP or
changing the public product's claims.

---

## Résultat en français

**L'ingénierie n'a pas encore mérité le statut de projet phare économique.**
Nous avons réalisé une épreuve concrète à partir d'une demande publique : placer
un composant dans une maquette IFC en respectant simultanément plusieurs surfaces
de référence. L'exemple publié demande un alignement contre le mur, une élévation
de **100 mm** au-dessus du plancher et un espacement de **2 mm** avec le voisin.
Les solides d'essai sont des géométries créées pour cette épreuve, et non une
maquette fournie ou acceptée par un client.

L'instrument fonctionne sans interface graphique. Il calcule une transformation
rigide, traite les mètres et les millimètres, et refuse les contraintes
insuffisantes ou incompatibles selon sa portée numérique déclarée. Les fichiers
IFC ont été exportés puis rouverts; leur géométrie, leur topologie et leurs
identifiants ont été vérifiés. Un obstacle volontairement interférent a été
détecté sans modifier le placement imposé.

Les **57 cas logiciels** préparés séparément ont réussi dès la première
exécution. Les **24 vérifications IFC finales** ont réussi. Le solveur classique
CadQuery obtient également le placement demandé. Cette voie conventionnelle
suffit donc à la portée testée; aucune nouvelle capacité inaccessible aux
méthodes existantes n'est démontrée.

Nous conservons le code, les deux fichiers IFC, les résultats et les conditions
de réutilisation. La première exécution IFC a échoué à cause du choix du moteur
de détection; la correction et deux améliorations des vérifications sont
documentées. Les coûts complets, l'acceptation d'un bénéficiaire, le surplus
réalisé et un successeur financé par les gains restent non établis. Les variantes
géométriques ne constituent pas un cycle économique supplémentaire.

La prochaine qualification exige un véritable résultat de projet, ses fichiers
autorisés, ses critères d'acceptation et une valeur économique observable. Les
données du concours PLE restent soumises à une autorisation d'accès. Aucun achat,
contact commercial, dépôt au concours, encaissement ou déploiement n'a été
effectué. La PR #630 demeure une proposition en cours, sans qualification du MVP
économique.
