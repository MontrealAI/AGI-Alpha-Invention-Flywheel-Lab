# GAME Ω X · The Living Singularity
## La singularité vivante

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/index.html?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/index.html?lang=fr) · [The filmed sky](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/index.html?lang=en&film=1) · [Le ciel du film](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/index.html?lang=fr&film=1)

**Try this.** Take Luma up the left trail of gold. Keep going through the two lights of the same circle. Wait for the sun to open, then lift. Resist the temptation to do anything else. On the filmed sky the last two pilots run out of power just as a ring turns toward them. A pilot that has stopped moving can still hold a light.

**À essayer.** Suivez la piste dorée à gauche avec Luma. Traversez les deux phares du même cercle. Attendez que le soleil s’ouvre, puis levez le doigt. Laissez faire les pilotes. Dans le ciel du film, un anneau en rotation finit par rejoindre deux pilotes à court d’énergie. Même immobile, un pilote peut retenir un phare.

The green record counts suns that opened without any of your links. Race the clock with a long chain or pursue independence. A round lasts up to 21 seconds of simulated time. Nothing restarts on its own. Choose the same sky to retry with identical initial conditions, a new sky to transfer learned velocities within the same climate, or resume before your last split. When it is possible to move only the final lift by three ticks, the round summary offers a computed alternate replay. The other inputs stay at their original times. If the run has already ended or an adjacent input blocks the change, that option is omitted.

Le record vert compte les soleils éveillés sans le moindre de vos maillons. Vous pouvez privilégier la vitesse ou l’autonomie. Une manche dure au plus 21 secondes de jeu. Le même ciel rétablit les paramètres de départ. Un nouveau ciel conserve les vitesses apprises, dans le même climat. Vous pouvez aussi reprendre le vol juste avant la dernière division. Lorsque les gestes le permettent, une autre reprise décale uniquement le dernier relâchement d’un huitième de seconde.

Use a finger, mouse, tap targets, arrow keys, Space to split, H for a single suggested target, P to pause. The question mark opens the guide, slow motion, effects, local recovery and offline download. Audio is optional. Reduced motion respects the system setting. Localized announcements supplement the canvas. Spatial play still depends on vision. Challenge URLs include the starting sky, climate, learned state and timed inputs. A recipient can play immediately, or select Watch. The game works offline from the downloaded HTML. Sharing with a friend points to the public site.

Au doigt, à la souris ou au clavier, utilisez les flèches pour diriger Luma, la barre d’espace pour diviser la chaîne, H pour viser une cible et P pour faire une pause. Le point d’interrogation donne accès aux commandes, au ralenti, aux effets, à la reprise et au téléchargement hors ligne. Le son est facultatif. Les annonces complètent l’image, mais il faut voir la position des phares. Le lien du défi contient le ciel, le climat, la mémoire de départ et les gestes. La personne qui le reçoit peut jouer ou choisir « Voir ».

### What the pilots do

A collision with unclaimed gold adds precisely one link. The nearest eligible head wins a contested pickup. Both moving lights must be covered together. A head with at least two links briefly keeps its contact for a number of ticks determined by chain length. More links increase this grace period and reduce steering speed. Independent pilots can complete each other's contacts. Each first ignition releases four new sparks and builds a permanent district for that round.

Lifting while dragging reverses the back half into a new pilot. One of its links becomes a head. Longer launches buy more range. A sun you helped light can charge a launch once, within its orbit plus 35 units, with at least three links before splitting. An explorer earns flight by collecting sparks and lighting suns. Remaining links on an exhausted pilot can be recovered. No shared wallet, payments, rights or redeemable tokens exist. Every resource is fictional.

An explorer chooses among growing, spanning, holding a contact, following a partner and racing to the far light. It avoids duplicate claims. There are two inherited orbit velocity estimates, two experience counts, a growth preference and a varying division threshold. Each pilot learns from observed angular displacement. A cooperative partner may contribute a better sampled estimate for one colour. Decisions run locally. A three-candidate signed angular correction searches 49 possible velocities. Every check after the first costs up to nine units of flight. Inspect the lineage in the pause or result view. The search algorithm itself is fixed.

### The filmed turn

This is a deliberately chosen illustration from a search across 1,700 seeds. In sky 5385468 the two target commands are (245, 811) at tick 0 and (110, 773) at tick 11. Lifting at 18 gives one sun, lifting at 21 gives six. The further lift results from ticks 15 to 26 are in film.json. At tick 19 the later run earns a solar launch. At tick 22 Luma splits. Sun contributors in order are Luma, 1, 1+2, 4, 4+5, 6+7. Pilot 5 runs out of energy at tick 237. At 259 a moving contact closes across resting pilots and reactivates the pair. The result at tick 300 has nine heads, six descendant generations, three duets and five independent suns. [Exact input trace](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/index.html?lang=en#lx.AQBSLPwAUiz8GBgAAAAD1ysBYbsFArAAAA).

The film uses the game renderer, a moving camera, a rewind between takes, cuts, timing changes, synchronized sound effects, localized titles and a still illustrated end card. The opening shows the early flight excerpt and reports its end result. Full play is available from the QR code, with the alternate timing in the result view. The painted ginkgo city and original instrumental were generated for this edition. All gameplay geometry and sprites are drawn in code. The score has no gameplay effect.

### Qualification

See [study.md](study.md) for the test plan. These are simulated controls and numerical trials. No participant is counted as having understood, enjoyed, abandoned or voluntarily replayed the game.

- Open lab.html locally to play any of three prototypes. The 42-world test for each control condition is in evidence/experiments.json. Practised bridge, lasso and slingshot agents won 42, 42 and 19 respectively. Average durations were 6.24, 7.39 and 17.08 seconds. A repetitive circular motion solved the lasso. The slingshot let random pulls beat the target in 10 worlds. The bridge gives a single physical rule to player, tail and autonomous head. The short, impatient test failed to win in all three designs. A tap in the shipped interface steers without requiring a sustained grip.
- Development snapshots v0 to v5 show the rejected balance settings. In v0 random flight won 64/64 while solo won 3/64. Later results use different sample sizes. These snapshots describe earlier builds, they cannot be reproduced with the final rules. The shipping stress test uses new seeds. An early guide that continuously chose every move also won 30/30. The published guide takes one decision per press.
- Across 96 fresh matched skies per policy in evidence/stress.json, the random agent won 16, repeated rapid splitting 8, a short first drag 0, noisy thumb pursuit 83, and practised unbroken chains 96. The solo controller lit zero independent suns. The one-gesture agent that released upon first light won 52 and averaged 3.43 independent suns. Simple skilled policies can win consistently. This leaves autonomy and speed as distinct mastery goals. The 1,248 simulated attempts passed input round trips and identity conservation across 27,169 claims and 6,470 births. The model permits contact by stationary pilots and deliberately allows competing pilots to share a sun. No equilibrium or universal optimum is established.
- In evidence/assay.json the first prediction landed within nine units of the centre 225, 848, 947 and 988 times out of 1,152 on unseen layouts after 0, 1, 2 and 3 training worlds per climate. Coordinate replay reached 88. A simple estimate from the same history reached 980. The training cost was 208,508 simulation steps and 7,372 probes. At exactly three probes, inherited correction, pooled correction and a direct signed-error solver all reached 1,152 centres. With exact wind even one prediction suffices.
- For 1,384 observed descendant planning decisions, replacing personal estimates with inherited estimates reduced first-probe error 829 times, increased it 437 times and tied 118. Example 1, generation 3 at tick 136, changes a first-probe miss of 41.15 units to 5.37. These are paired counterfactual predictions on learner-selected encounters. They are correlated and do not by themselves demonstrate additional victories.
- The full transfer study supplies identical gestures, clocks and initial range. Actual probe counts differ because a good first prediction saves flight. Learned search won 93/192 vs 75 from-scratch signed correction and 84 personal-only. The learner gained 0.380 suns on average over signed correction, paired standard error 0.113. A trained frozen prior and one inherited probe both won 95. The adaptive and coordinate-step methods labelled reset and direct in the tables use near-identical candidate steps. The signed solver, called slope in the data, is the stronger direct comparison.
- A further stress test, evidence/cold.json, uses the film's two fixed targets and release tick on 160 new layouts, with no training, one related flight or a changed climate. Cold wins were 110 for the learner, 104 for the solver and 119 for the unaided constant one-probe policy. With one related sky both learned and frozen won 111. Changing climate narrowed the gap against signed search to two wins. Spending range on accuracy can be counterproductive. Competitive advantage over the strongest matched alternatives remains unproven. No claim of recursive self-improvement or general intelligence follows.
- **Open human test.** Observe an unprompted first attempt and whether the player chooses another round before being asked. Later ask them to recreate a pilot's move in a different sky. Record reason, early exit and failures separately. Optional local notes export distinguishes started attempts, inputs, replay forks and in-session restarts. It cannot observe someone after they leave, or establish intent. Nothing is transmitted. Watching a film or a replay does not count as starting a round. There is no pressure to continue.

**En bref.** Les pilotes apprennent à prévoir le mouvement des phares. Après trois mondes d’entraînement, leur premier essai atteint le centre 988 fois sur 1 152, contre 225 au départ. À trois essais, un bon calcul direct fait aussi bien. Dans une série de 192 manches, la stratégie adaptative gagne 93 fois, contre 95 pour une mémoire figée. Dans une autre série de 160 manches sans entraînement, une règle fixe gagne 119 fois, contre 110 pour les pilotes adaptatifs. La supériorité générale reste à établir. Le plaisir de rejouer doit être mesuré auprès de personnes qui choisissent librement de recommencer.

### Reproduction

Run from this directory. Node 24 was used. No runtime network dependencies. For native rendering use @napi-rs/canvas 0.1.100 and the Inter and Space Grotesk fonts. Media production used FFmpeg 7, Python 3, NumPy and ReportLab. Encoded bytes may differ with fonts and codecs. The standalone HTML rebuild is exact. Tests of the event handlers use a native canvas and a minimal DOM shim. They do not qualify physical devices.

```sh
node feature.cjs
node build.cjs --check
node compare.cjs
node stress.cjs
node assay.cjs
node cold.cjs
node studies.cjs
node play.cjs
bash render.sh
# Use the temporary directory printed by render.sh
python3 verify_films.py "$render_directory"
```

The save key game.omega.x.flight1 belongs exclusively to this edition. Storage that is unavailable, invalid, full or modified by another window falls back to session play. Keep older edition files byte-identical. Verify the bilingual Arcade registry and standalone build with the repository research-site tests.
