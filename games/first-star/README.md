# Infinite Evolution Arcade · The First Star Ω

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/first-star/?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/first-star/?lang=fr) · [Offline HTML](../../docs/research/infinite-evolution/first-star/index.html) · [The Living Game](../../docs/research/infinite-evolution/living/) · [Stellar Ascension](../../docs/research/infinite-evolution/stellar/) · [NOVA](../../docs/research/infinite-evolution/nova/)

![Luma and her first pupil](../../docs/research/infinite-evolution/first-star/poster.webp)

Draw a circle around the golden seed. The little pilot stretches that shape to catch a diamond you missed. When you see two colours, draw half the ring and lift. The pilot solves the missing part. Catch the diamonds, keep × outside, then reverse the spin the rival has learned. See the paths, costs and parentage behind each invention under Ω.

Fais le tour de la graine dorée. Ton élève étire la boucle pour attraper un losange. Sur un cercle bicolore, trace la moitié du cercle et lève le doigt. Ton élève trouve le chemin du retour. Entoure les losanges, évite le × et inverse le virage que ton rival a appris. Ouvre Ω pour voir la lignée de chaque invention et le coût des essais.

Use a finger or mouse. Hold Space to fly and release to hand over. Enter guides one turn. Left and right select an island. Up and down reverse direction. P pauses, O opens the lineage. The local playtest note in Pause sends nothing. All $ points and SOV are fictional, nonredeemable and confer no financial rights.

Souris ou écran tactile. Maintiens la barre d’espace pour voler et relâche-la pour passer le relais. Entrée guide un virage. Gauche et droite changent d’île. Haut et bas inversent le sens. P pour la pause, O pour la lignée. Ton avis reste sur ton appareil. Les points $ et les SOV sont fictifs, non échangeables et sans droits financiers.

## Rebuild and test

Run from this directory with Node 24. The standalone embeds all its media. The game uses the original Living economy validator and 16-ray demonstration encoder directly from the sibling source. No third-party JavaScript delivery, online model, account, collection or external payment. An original instrumental loop and original painted sky accompany Canvas 2D animation. Existing edition slots remain separate. Load the game offline by opening the built HTML. Browser storage on file URLs may differ by browser, so export a copy for portability.

```sh
node build.cjs /tmp/first-star.html
cmp /tmp/first-star.html ../../docs/research/infinite-evolution/first-star/index.html
node tests/prototypes.cjs
node tests/worlds.cjs
node tests/saves.cjs
node tests/transfer.cjs
node tests/tuned.cjs
python3 ../../tests/test_research_site.py InfiniteEvolutionTests
# With playwright-core and an appropriate browser executable
CHROMIUM=/path/to/chromium node tests/bench-play.cjs
CHROMIUM=/path/to/chromium LANGS=en PEN=yes node tests/play.cjs
CHROMIUM=/path/to/chromium LANGS=fr PEN=yes TOUCH=yes node tests/play.cjs
```

Open [the three playable prototypes](tests/prototypes.html) from a local checkout. Precision rejects wide endpoint gaps. Magnet accepts near closures. Relay lets a second path complete a real gap. The shipped version starts with Magnet and switches to the learned Relay. The first two browser runs in this build used a brief failed gesture, pointer or emulated touch through the first shared circuit, a reload, then guided keyboard input including a blocked repeated turn, reversal, lineage and a second sky. See the JSON files for inputs and timing. They are synthetic runs on Linux. No human enjoyment rating is inferred.

## Evidence and limits

Each verified circuit transfers integer points from the finite buyer pool to cash or tools. Cash plus tools plus buyer reserves equals 120 times the number of opened skies. A shield can salvage a blocked order once. A telescope reveals extra contracts after two search investments. Repeated order IDs cannot pay twice. Handwritten saves are local and have no competitive trust. The recoverable Living bytes stay in their own slot even if only the ledger validates. The archive shortcut requires a verified snapshot before navigating to the historical build. A direct visit to an old URL still runs that exact historic code.

The test in worlds.cjs exercises 24 seeds, four investment rules, three target orders and three skies per run with deterministic repeats. The first version favoured saving every point. In the revision, pooled cash over 24 runs favours conserving points in order 0 and investing in search in order 2. This is a finite strategy sweep. It establishes neither equilibrium nor exploit freedom.

One inherited program contains a radial outline, turn, duration, six search weights and a clearance setting. A child can rotate, stretch, tilt, blend, bend or tighten a route. A returned route is scored on actual containment, length and exclusions. The optional lens reports the first candidate and chosen candidate on that same board. The founders' final handoff uses the original radial outline again. The extra violet scout previews opportunities and earns nothing for its previews.

The initial policy lost to direct search at both budgets. The successor can transmit a successful clearance setting. In transfer.json, there are 96 seeds, eight training steps, four unseen boards, checks at steps 0, 4 and 8, and five or ten evaluations per board. Keeping a constant margin weakens the final score. Removing recombination slightly improves it. Replay repeats its geometry. Reset samples anew. The cooperative arm alternates blend and sensor search after its initial candidates. Direct search uses a sensor-derived route plus local refinement. Equal probes do not imply identical CPU cycles.

A harder comparison in tuned.json selects a direct-search margin from six presets on 64 development cases and then compares on 96 fresh families. Both arms receive equal per-board warmup and evaluation budgets. The extra offline tuning grid is separate. At five probes, family minus tuned direct is −0.095 points. At ten it is +0.034. The paired 95% bootstrap intervals resample families, conditional on the generator and selected presets. These mixed and small effects do not establish broad superiority. The boards are related by construction. This is game-specific geometry, with no evidence of general intelligence.

Earlier files labelled early, reduced-motion, initial or before describe development builds. A frame-start defect in reduced motion was corrected. A timed browser reversal was replaced by a wait for visible rival feedback. The cause of a historical Firefox child-process exit was not established. No claim of coverage on a physical phone, branded Mac browser or an independent human playtest.
