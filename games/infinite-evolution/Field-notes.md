# The Living Game · What changes when a loop learns?

A player can fly the same opening sky twice, drawing a narrow ellipse on one run and a broad circle on the other. Compare **Pause → My living tree**. The first outline should differ. Choose the first stroke to lead again. The next mint route now depends on that choice, the unclaimed stars and the current threats.

Dans le même ciel, trace une boucle ronde, puis essaie une boucle allongée dans une autre partie. Ouvre **Pause → Ma lignée**. Choisis ta première boucle pour mener le prochain vol et observe la trajectoire turquoise. Les deux pilotes se partagent un seul champ. Leurs boucles peuvent déclencher un pont en se croisant.

## What the game actually does

1. A crossing closes a stroke. The pilot has to enclose something useful to teach it. A guided turn uses ordinary waypoints. The flight path supplies the shape and timing. No stroke, receipt or score comes from the example animation.
2. The game samples an outline on 16 rays. The pupil remembers what it captured, the pace and the task. Only a completed order and the following investment can deploy it on a new sky. A pilot can opt out. A new stroke can join the team, and an older pilot can be recalled.
3. Each active pilot gets one expedition per flight. Two pilots share the field area, each with a radius scaled by 1/√2 before shape variation. Instruments and compute affect reach. This equalizes projected area for equal shapes, not CPU work. A bridge opens when two useful sweeps intersect within a short window. The bridge can pierce a guardian and clear the route through thorns.
4. An expedition that accomplished work can propose edits. Funding determines the size of a bounded search. The pupil can change where it aims, how far it leads a moving target, its timing, shape, specialization or cooperation, and borrow from a teammate. It inherits a revised search policy only after winning separate training and exam comparisons. A rejected candidate leaves the parent in place. [Generations](Generations.md) documents the representation and counterexamples.
5. A special celebration requires a real deployed descendant at depth two or greater. The game freezes the remaining opportunities at closure and counts the result against its parent’s projected path. The comparison values a star at 1, a rival interception at 4 and a useful seed at 6. These are local measures of work. The parent never consumes those objects. This test compares routes on one snapshot, not two independent worlds or a human opponent.
6. Only the buyer’s verified order enters the ledger. Pupil stars charge the lab and can win a race for a scarce resource. No learning test, interception, bridge, save, replay or sharing operation pays money. The game uses integer strings and BigInt. Wealth equals cash plus capital and equals cumulative receipts less operating cost. Fictional SOV is a separate settlement ledger. Neither unit has cash value.

The lineage is a bounded local history. It keeps at most 24 programs and 24 recent negative trials. Deep ancestors can age out. The animation in the tree replays the learned outline, not an entire world or a video. A challenge link shares a seed, not a credential or saved balance. Local files have structural and ledger checks, but no trusted server certifies player achievements.

## Which game did we keep?

Three browser variants used the same four-flight sprint on sky 51237, the same opening assistance and the same selection pattern. We changed the planner by replacing the edition literal before loading the offline file. Wall-clock input spacing makes individual results noisy. Raw logs are under [evidence/field](evidence/field). These runs precede the little-sun gate.

| Planner | Pupil’s first independent catch | Bridges through flight four | Simulated net dollars |
| --- | --- | ---: | ---: |
| Fixed replay | 0 stars, 0 seeds | 0 | 2,451,735 |
| One adaptive pilot | 13 stars, 1 seed | 0 | 2,246,275 |
| Two pilots sharing a field | 13 stars, 1 seed | 2 | 2,201,892 |

Fixed replay finished all four sales but failed the autonomous-work assertion. It earned the largest score in this small sample. The paired design lets the player choose between interception and cooperation. We kept that tradeoff. These three playthroughs give no evidence of a reliable profit advantage.

The first two-pilot design collected 12,103 stars and formed **zero** bridges. Both pilots got full reach and optimized separately. We preserved [the failed run](evidence/living-unbalanced.json), split the field area, and let the second pilot price intersections with its partner. The [repeatable field comparison](evidence/living-field.json) used twelve seeds, two teaching shapes and ten fresh boards per shape. There were 240 boards per variant. Enemies and subsequent player pickups were absent. We forced a reload about 467 ms into each board and recalled the original stroke on board six.

| Variant | Stars | Seeds | Bridges | Rejected trials |
| --- | ---: | ---: | ---: | ---: |
| Fixed | 792 | 0 | 0 | 0 |
| Solo | 4,966 | 336 | 0 | 71 |
| Pair | 5,638 | 423 | 115 | 164 |

The separate [generalization tournament](evidence/genome.json) gave the inherited learner 29.353 work points on average against 15.819 for fixed replay, 29.251 with search weights reset and 31.184 for strong direct search. The small difference over reset was inconclusive. The learner really changes how it proposes its next edit, but inheritance alone has no established performance advantage.

The [flight and economy exercise](evidence/living-weave.json) used actual game logic with a simulated DOM and clock. Across 344 deliveries the harness counted 97 reloads, 96 crowns, four reboots and two repeat proofs. Desktop and portrait campaigns each completed 28 flights through six eras. Parallel routing took 374 active seconds across matched sessions against 401.322 for direct play. The opening-loop policy collected the most stars and earned less net value. The tests do not prove universal optimality. See [market trials](Market-results.md) for nine strategies, reduced demand, invalid actions and opportunity costs.

## Blind trials and corrections

Two independent AI testers saw the screen and used ordinary controls without reading the game source. They were not human participants. [The French tester](evidence/field/pilot.md) reached eight deliveries, exposing a repetitive route. The lab now requires a useful loop after the opening flight. Fly around the little sun, intercept an adversary or connect with a pupil. Assistance stays available for motor accessibility. A second [English tester](evidence/field/newpilot.md) earned three receipts and got a hand-drawn four-sided loop into the tree. Their opening half-turn failed to advance the guide. The same mouse test now recognizes the arc and hatches one pupil. Compare trace0.json with trace.json. The lesson also names the two remaining seeds and keeps popups away from the counters.

The first six-flight Chromium recording attempt ended in a crashed target during flight four (sun.json). Later runs completed after freeing workspace memory and revising the guide. The original crash cause was not isolated. Retesting in emulated conditions does not resolve the Mac Brave field report. This game is a local bounded simulation. It makes no assertion about general intelligence or the future economy.

## A replay you can inspect

[Watch flight four](media/Living-Game-Grand-EN.mp4) · [Regarder le quatrième vol](media/Living-Game-Grand-FR.mp4)

On sky 51237, pupil 5 inherited from pupil 3. Its second-generation shape won **17 to 5** on the live board. Its 17 stars were real catches in the game. The 5 is a weighted counterfactual value for the parent, not a second payout. See the corresponding JSON for the input log and the winning route. Replay the tree for the curve. The flight log is local to each player.

Dans le ciel 51237, le pilote 5, descendant du pilote 3, a cueilli **17 étoiles** et créé un pont. La trajectoire de son parent aurait valu 5 points de travail au même instant. Le jeu ne crédite jamais le trajet hypothétique. L’argent fictif du jeu provient seulement des livraisons vérifiées.

The two introduction films are single continuous browser takes. The shorter clips capture the first successful duel and show the tree. The recording harness supplies the same initial seed, ordinary input events and a virtual browser clock at 20 frames per second. The game's original sound events are rendered offline to stereo audio. This does not measure real-time frame rate. To reproduce (Node.js, Playwright, Chromium, ffmpeg and ffprobe):

```sh
node tests/living-film.cjs index.html ./captures en
node tests/living-film.cjs index.html ./captures fr
node tests/grand-film.cjs index.html ./captures en
node tests/grand-film.cjs index.html ./captures fr
```

The garden mode, earlier films, test cases and their dated manifests are retained for comparison. For Stellar's historical pupil transfer use tests/pupil-transfer.cjs with the archived Stellar HTML. Use tests/living-transfer.cjs for the new edition. Tests of storage denial and unavailable graphics are fault injection. The synthetic Gamepad API is not physical controller evidence.

## Keeping your family tree · Protéger ta lignée

During release review, a second tester found that the ruby thief could claim a star twice. Resizing the board or switching languages replaced all the star objects while the thief was chasing one. On sky 51237, flight three, star 44 appeared twice in its cargo. On reload the game correctly rejected the duplicate but then discarded two learned pilots. The deployed predecessor has no ruby thief.

The thief now looks up the current star by its number before moving. It drops a dead target even when the board is empty. Across three seeds, two teaching strokes and nine layout schedules, **30 of 54** cases failed before the repair. **All 54** retained the exact tree afterward. The first and last runs are in [resize-before.json](evidence/field/resize-before.json) and [resize-after.json](evidence/field/resize-after.json). This deliberately stressed set does not estimate how often players would encounter the bug.

A separate safeguard copies an unreadable local save into the same slot name with the suffix `-unreadable` before a new game can replace it. If the backup cannot be written or would displace a different backup, the old slot remains and play continues in memory. Pause and export your current flight before leaving. A preserved copy does not guarantee that damaged data can be reconstructed.

Le voleur rouge pouvait ramasser deux fois la même étoile quand on tournait l’écran ou qu’on changeait de langue. Au rechargement, la lignée pouvait alors disparaître. Le voleur retrouve maintenant sa cible par son numéro. Les 54 essais ont conservé la lignée au complet. Si le jeu ne peut pas mettre une sauvegarde illisible à l’abri, ta nouvelle partie reste en mémoire. Mets le jeu sur pause et exporte ta partie avant de quitter.

```sh
node tests/relayout.cjs
node tests/unreadable.cjs index.html
ROTATE=1 node tests/living-play.cjs index.html duet en 4
ROTATE=1 node tests/living-play.cjs index.html duet fr 4
```

The first candidate (commit c6a55201d87584e62b4d557ff572db69832814a6) has digest `ab267891aeef64816a80ec60e62f8ed5a73acd12bfdbddde65c3572faaebf475`. Its earlier field runs remain for comparison. The corrected build has digest `80b43c4efbf312c490644ce01ddb935ba7c2275b7a4445feea3af75e34ad0f74`. The four films and the rotation and unreadable-save browser checks here use this corrected file.
