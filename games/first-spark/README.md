# GAME Ω IX · The First Spark / La première étincelle

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/first-spark/index.html?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/first-spark/index.html?lang=fr) · [Last shot](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/first-spark/index.html?lang=en&film=1) · [Dernier tir](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/first-spark/index.html?lang=fr&film=1)

**Two lights in one flight hatch a pilot. Turn all six diamonds gold in two shots.** Touch a diamond or drag to aim between targets. Let go. Hold during flight to speed up. A teal ring in the preview marks a birth. Each heart extends the next generation's reach. Start over for the same puzzle and memory, or take the population's discoveries to a new star. Retry a last shot to change the outcome. Some five-heart endings have a hint that the engine verifies by playing the alternative.

**Deux lumières en un vol font naître un pilote. Fais passer les six losanges du bleu à l’or en deux tirs.** Touche un losange ou glisse pour viser entre les lumières. Relâche pour tirer. Un anneau turquoise annonce une naissance. Chaque cœur allumé prolonge le vol des générations suivantes. Recommence la même étoile ou emporte les découvertes de tes pilotes vers une autre. Dans le défi du film, vise le losange bleu en haut à droite. Après la victoire, choisis « Pilote le nº 5 », observe sa courbe, puis essaie « Parent ». Reproduis ensuite le virage du pilote en visant un peu au-dessus du cœur de gauche.

Up and down cycle diamonds. Left and right change direction. Hold Shift for quarter degrees. Enter or space launches. P opens pause and help. On a pilot lesson the arrows rotate freely. Use keyboard focus, reduced motion, optional sound and spoken status cues. The spatial puzzle still requires visual guidance. The HTML runs from disk with no network. An explicit visit to the Arcade, films or another player's URL requires a connection. The local slot `game.omega.ix.spark.1` stores only the last valid star. A damaged slot, storage denial, concurrent change or quota error disables writing. Other editions are never read or written. No analytics, external fonts or runtime dependencies.

## The experiment you can play

Star 426452 opens the trailer at tick 84, with one heart and one shot. The first bearing was 1046 quarter degrees. A tap on the upper right diamond gives 1278. The player links five lights. Pilot 5 launches from light 16, after pilot 4. The inherited targeting rule 1 yields 766. It finds one light. Rule 36 compensates for the bend, yields 855 and catches light 38 and heart 3. The second contact funds the next pilot.

| Replay of the same two shots | Hearts | Lights | Pilots born | Deepest generation |
|---|---:|---:|---:|---:|
| Impose the parent rule at flight 5 | 3 | 12 | 4 | 3 |
| Allow the pilot's choice | 6 | 27 | 11 | 10 |

Choose **Fly as #5** after the win. Watch, select **Parent**, then **Try again** and draw the counterturn toward the upper left. Both futures are simulated. The six original observations at that decision stay fixed. Matching a heading preserves its original rule when several rules point the same way. The practice branch never changes your saved round. Share carries the real challenge, including seed, starting weights and up to two legal player headings. Watch and play start from the same 72 weights. The short film link jumps to a verified prefix. It is a deliberately selected demonstration.

## How the star works

A flight follows a segmented trajectory with bounded curvature. An unlit cell can be reserved once. In each wave, pilots choose in birth order and later siblings see earlier reservations. Simultaneous presentation shows the resulting non-overlapping assignments. Every second new light on an individual flight commits two cells to one child. Unpaired lights build outposts but cannot be spent twice. Six hearts extend range from 163 up to 229. Chasing an isolated heart can sacrifice a birth. Broad clusters can sustain a chain and still miss the frontier. There is no wallet, redeemable asset, rights, or payment. Every score and resource is fictional.

The 72 targeting rules combine six local preferences, two ranks, three offsets and optional gravity compensation. A pilot tries at most six distinct headings, scores contacts (2 per light, 9 more per heart, 7 per pair) and flies the best tested route. This utility drives search only. The player wins by lighting the six hearts. A bounded, decaying weight records advantage over the pilot's mean tested utility. The selector can inherit a parent rule, mix its targeting family with another offset, exploit an archived rule, refine a promising direction or explore. Accumulated relative performance of compensated and uncompensated rules changes proposal order. These are hand-designed updates. The rules themselves are finite. The flight ledger stores the parent, source, attempted headings, utility and weights before and after. Open Ω Lineage and expand a flight to inspect it.

## Qualification on the packaged engine

All entries here are model or software measurements. Human starts, spontaneous rematches, abandonment, delight, comprehension, motivations and learning remain unmeasured. No claim of general intelligence, recursive superiority or popularity follows from these experiments.

**Four prototypes.** Open `lab.html` locally. Switch rules on the same sky, drag and release. `compare.cjs` plays all four controls through their actual handlers. The sweep used 80 common stars and eight input policies per rule. The ripple controller selects a position, so its probe space differs.

| Control | Random wins | Noisy planner wins | Greedy precision wins |
|---|---:|---:|---:|
| Straight ray | 17.5% | 71.3% | 93.8% |
| Rim rebound | 35.0% | 86.3% | 97.5% |
| Inward curve | 25.0% | 62.5% | 87.5% |
| Placed ripple | 30.0% | 76.3% | 81.3% |

The curve makes a near miss teachable. A descendant can visibly aim away from a target to hit it. Straight rays have no such counterturn, bank shots were too forgiving, and a placed pulse weakens the connection between a gesture and the pilot's heading. This is a design judgment. Early tuning runs remain under evidence, including a 58/64 random bank-shot result and earlier ripple results. Preliminary, three, strong, unbiased, stage1, stage2, stage1-lab, ripple-early and taps-before are historical diagnostics of earlier configurations. Use lab.json, ripple.json and the following final runs to reproduce the shipped measurements.

**Matched play.** `qualify.cjs 160` uses a distinct 160-star series. Across 1,280 two-shot or earlier-finish simulations, every serialized round rebuilt exactly. Cells earned 27,747. Cells committed 21,688. The precision controller rates 141 headings by immediate utility, with 140 wins. A controller testing six or fewer blue targets won 123. The maximum-contact policy won 120. A noisy planner testing 17 headings won 96. A fixed heart order won 92. An impatient random cell picker won 46. Random bearings won 19. Repeating the central heading won two. A 1.25° change affected the opening heart total in 172 of 320 perturbations. Of 89 five-heart finishes by noisy and random controllers, 85 had a verified rescue in a bounded search with the first move held fixed. Misses are retained.

**Input abuse.** In taps.json, tapping the pilot twice with an optimizing guide won 115/160. With the released pair demonstration and simple opposite-side second bearing it won 23/160. Both produced 160 first-shot births. Two random points over the whole play surface won 30/160. Random points inside the disc won 33. Repeating the initial heading added no wins over five opening wins. These are scripted attempts. They cannot measure intent.

**Reinvestment.** Paired initial memory and identical launch commands produced 56/160 wins with births and growing range, 22 with births and fixed range, and zero without births. These interventions change reachable territory and compute together. They measure the consequence of capability investment in this game.

**Equal probes.** 1,570 matched decisions on those 160 stars had at least six distinct legal headings. Every six-probe selector receives the same geometry, move library and heading budget. Means are computed per star before averaging. The comparison conditions on states visited by the deployed policy. It evaluates one-step utility. Paired standard errors are across stars. Ordering work and prior training cost are separate.

| Selector | Mean utility | Difference from live ± paired SE |
|---|---:|---:|
| Direct broad search + refinement | 11.129 | +0.302 ± 0.069 |
| Trained, frozen weights | 10.897 | +0.069 ± 0.044 |
| Live inherited search | 10.828 | — |
| No recombination | 10.818 | −0.010 ± 0.017 |
| No learned turn preference | 10.655 | −0.172 ± 0.039 |
| Reset proposals | 10.634 | −0.193 ± 0.058 |
| Uniform random probes | 9.966 | −0.862 ± 0.114 |

Reference scores with different budgets were 5.543 for a fixed rule, 1.865 for parent bearing, 2.100 for training coordinates and 12.347 for the whole library. The direct optimizer leads. Recombination has no clear advantage here.

**Transfer.** A separate 128-star experiment froze memory after 0, 1, 4 and 12 training stars. Across 1,305 held-out decisions and six probes per selector, mean utility was 10.815, 11.040, 11.148 and 11.142 respectively. At four, 52 stars improved and 16 regressed, with a paired gain of 0.333 ± 0.068 over untrained. Twelve shows no further clear gain. Direct search reached 11.252. Training used an additional 93,297 tests across all histories, separate from 46,980 evaluation probes. There is evidence of limited transfer, with no established superiority over direct optimization.

**Can the pupil teach?** Of 256 further noisy-controller stars, 251 offered an eligible novel route with a positive *local* gain. Exact reenactment reproduced all 251 outcomes. Replacing just that decision with the inherited direction left 157 stars with fewer hearts, 86 equal and eight with more. The selected route made the difference between defeat and victory 108 times. A ±2° perturbation preserved the target sequence in 386/502 tries. Lessons are selected for a local improvement after play. This is an intentionally biased highlight test. It does not measure a typical child or a human's skill.

**Human protocol.** Give the plain link to a new player without instructions. Observe the first gesture, time to first pair, surprises and whether they stop, replay or choose another star. Ask why only after they decide. Count a voluntary return only on a new launch chosen before any prompt. Separately ask them to reproduce a pilot's turn, then try it on an unseen sky. Keep required attempts separate. Help → Playtest notes counts starts, completions, changes and practice in this tab only. It can export an optional local note. It cannot observe a closed tab or infer motivation. No telemetry is sent.

## Reproduce

From this directory, use Node 24.24.0. Building the game only needs Node built-ins. The two canvas event tests and film renderer use @napi-rs/canvas 0.1.100. Rendering also uses FFmpeg 7.1.6 with x264, DejaVu fonts, Python, NumPy 2.3.5 and ReportLab 4.4.10.

```sh
node build.cjs --check
node feature.cjs
node lab.cjs 80
node ripple.cjs
node qualify.cjs 160
node taps.cjs > evidence/taps.json
node transfer.cjs
node forks.cjs
node compare.cjs
node play.cjs
bash render.sh
```

Run `node build.cjs` to rebuild the standalone file. The archive manifest and Pages builder pin its exact bytes. The native canvas event tests use a simulated DOM and inputs, including blocked, malformed and quota-limited storage. They exercise the actual inline script. They do not certify a browser or physical device. Use the repository's research-site tests for the registry, identical archive contents, standalone source correspondence and both MP4 containers.

The original cover artwork and instrumental audio were generated for this edition. The game draws its actors, buildings and trajectories in Canvas. The film uses the same engine, sprites and replay, with camera moves, retiming, localized captions and a labelled comparison against the parent rule. The audio mix uses event times. The two public encodes and the higher-bitrate masters are 22 seconds, 660 frames, H.264 1080 × 1920 and stereo AAC. Rendered video bytes can vary with local fonts and codecs. The QR target is also in each file's metadata. The game, challenge state and input sequence are independent of video timing.
