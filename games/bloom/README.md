# GAME Ω XI · BLOOM / ÉCLOSION

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/bloom/index.html?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/bloom/index.html?lang=fr) · [Standalone HTML](../../docs/research/infinite-evolution/bloom/index.html) · [Results / Résultats](evidence.json)

**Connect twins. Each robot you cross can do the same at a right angle.** Swipe along a row or column without gaps, or tap both ends. Hold to read the dotted branches before releasing. Every line removes robots. Seeds at the bottom push the survivors up. Protect the red columns and wake 100 for a star. The glimmering first line wakes 18. Can you find 20?

**Reliez deux jumeaux. Chaque robot traversé peut faire de même à angle droit.** Glissez sur une ligne ou une colonne sans case vide, ou touchez les deux extrémités. Avant de lever le doigt, observez les pointillés. Les robots éveillés s’envolent. Les graines du bas poussent les autres vers le haut. Dégagez les colonnes rouges et éveillez 100 robots pour faire naître une étoile. La première ligne lumineuse en éveille 18. En trouverez-vous 20 ?

| | English | Français |
|---|---|---|
| 1 | [Watch the gold line](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/bloom/index.html?lang=en#b1.6nt.1.6b) · Open **Watch**, then **See why**. Watch green C7 turn down to leave the upper route open. | [La ligne dorée](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/bloom/index.html?lang=fr#b1.6nt.1.6b) · **Voir**, puis **Détails**. Le robot vert en C7 descend et libère le passage en haut. |
| 2 | [A memory in five swipes](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/bloom/index.html?lang=en#b1.13d3.1.osgm675bhF) · **Watch**, then **See the two routes**. The first discovery changes the fifth move. | [Cinq coups pour une découverte](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/bloom/index.html?lang=fr#b1.13d3.1.osgm675bhF) · **Voir**, puis **Comparer les deux trajets**. La découverte du premier coup change le cinquième. |

Select the name at the top to change gardens or difficulty. All three levels are open. Keyboard controls are arrows, Enter or Space for each end, H for a hint, U to undo, P to pause. Pause also offers reduced motion, a saved game if present and an offline copy on the website. Playback and takeover are practice. Audio starts off. No remote services, accounts, advertising or purchases.

Touchez le titre pour changer de jardin ou de niveau. Les trois niveaux sont accessibles dès le départ. Au clavier, déplacez-vous avec les flèches et sélectionnez chaque extrémité avec Entrée ou Espace. H donne un indice, U annule un coup et P met le jeu en pause. Le menu de pause permet de réduire les effets, de reprendre une partie sauvegardée et de télécharger le jeu depuis le site. Les reprises et les relais servent à s’entraîner. Le son est désactivé au départ. Aucun compte, achat ou service à distance.

## What changes when a robot learns?

An interior robot can connect once to a matching robot on the perpendicular axis. Empty cells and already used robots block travel. Resolve one generation at a time. Longer chains can change direction repeatedly. Exact ties use stable traversal with the first swipe oriented by cell index, so reversing a swipe gives the same cascade. No robot scores twice. Supply depends on seed, move and difficulty. The game shows the next supply before you move.

Each plan ranks turns by six integer weights on length, aggregate reach of possible children, longest child, child count, pressure and column load. Six complete traces compete on the same swipe. They include longest first, a trained policy, two complementary scouts and two variable slots. The latter use a retained plan or variation, plus a crossover and mutation trial. A non-greedy plan beating the parent passes on its weights. Success enlarges the next mutation step, failure shrinks it. The result first minimizes overflow, then prefers larger harvests and flatter columns. A hint enumerates all legal gestures with this same planner. Neither hints nor previews teach or advance state.

The one-move demonstration was selected with `openings.cjs`. The longest plan reaches 11, the chosen plan reaches 18 in five branch generations. The five-move demonstration was **searched for** with `legacy.cjs`. On its final move the policy retained from the opening reaches 28. Fresh search, the trained static portfolio and our direct search each reach 23 on that exact final position. The replay stores only inputs. No film, bonus outcomes or precomputed scores drive these results.

## Ce que le robot apprend

Un robot traversé peut rejoindre une fois un jumeau sur l’axe perpendiculaire. Une case vide ou déjà occupée par une autre branche arrête la ligne. Les branches se déploient génération par génération. Un robot ne compte qu’une fois. Le sens du geste ne change pas le résultat. La rangée du bas annonce la prochaine montée.

Six stratégies évaluent le même geste. Elles pondèrent la longueur, les ramifications possibles et la pression des colonnes. Une stratégie qui fait mieux que sa devancière peut transmettre ses six poids au coup suivant. L’amplitude des mutations s’adapte au résultat. Le jeu limite d’abord les débordements, puis privilégie le nombre de robots éveillés et l’équilibre des colonnes.

Les deux exemples ont été choisis après exploration. Au cinquième coup du second exemple, la stratégie du premier coup éveille 28 robots. En repartant de zéro sur la même grille, on en éveille 23. La reprise recalcule les coups à partir des gestes. Ce résultat particulier ne démontre aucune supériorité générale de la mémoire.

## Experiments / Expériences

Use Node 18+ in this directory. All scripts use built-ins except the optional browser tests. Run retraining commands on a working copy as they rewrite the weight files.

```sh
node build.cjs --check
node test.cjs
node compare.cjs 80
node study.cjs --check
node openings.cjs
node legacy.cjs
# Optional local builds
node build.cjs --lab
node learn.cjs
node scout.cjs
node build.cjs
# With Playwright and an existing Chromium executable
CHROMIUM=/path/to/chromium node browser.cjs
CHROMIUM=/path/to/chromium node arcade.cjs
```

- Three playable prototypes use the same boards. The opening wakes 6 with a single cut, 17 with one successor per generation and 18 with the branching rule. In 2,880 simulated games with the longest branch policy, four steering rules and an observation limit of 100 turns, Arcade mean turns for the longest swipe were 4.8, 17.5 and 19.1. Steering to protect tall columns yielded 7.2, 39.3 and 55.5. The branching version lets one gesture defend several threatened columns. This is the design reason for the choice.
- The full planner played 576 simulated rounds across three difficulties and four steering rules, 48 common seeds each. In Arcade, 1 random legal player, 38 longest-line players, 34 immediate-harvest players and 48 overflow-aware players out of 48 reached 100. The latter enumerates all legal swipes, as does Hint. This is a deliberate assist, and scores are local. The 100-turn measurement cutoff does not limit the game.
- The independent invariant suite replays 360 sequences, with 2,308 moves on this release. It checks crossing geometry, conservation including spill, replay from gestures, direction symmetry and invalid links. Zero of these uncurated moves selected a previously changed weight vector by identity. The two targeted inheritance replays are separate.
- Training uses synthetic boards 0–639 and 0–1535. Early development on 3,975 eligible positions from 300000–304095 exposed a weak four-plan variant. Direct search won 44 comparisons to 16 against it. Two complementary policies were then fitted on the training range. After freezing the six-plan procedure, `study.cjs` evaluated synthetic boards 630000–638191. Each eligible board has at least one nontrivial choice under longest-first resolution. Plans see the same action and incoming robots. Selector state transfers for blocks of 16 cases. The 7,969 eligible positions are a test of local choices, distinct from full game outcomes.
- The untrained direct arm tests six hand-designed plans, including pressure and short-turn specialists. Portfolio uses the same learned anchors with two static alternatives. Reset retains training and restarts proposal state. Fixed holds mutation radius constant. Clone removes crossover with the direct heuristic. The budget matches **six trace evaluations**, with different preprocessing and CPU costs. Single-policy baselines use one. Cells below count paired decisions by actual planner utility, including the skyline tie-break. The JSON records competitors’ perspectives in better/worse.

| Opponent / Adversaire | Bloom wins / Gains | Losses / Pertes | Ties / Égalités |
|---|---:|---:|---:|
| Random weights / Poids aléatoires | 756 | 201 | 7012 |
| Direct / Recherche directe | 200 | 88 | 7681 |
| Static portfolio / Répertoire fixe | 41 | 34 | 7894 |
| Reset / Remise à zéro | 22 | 33 | 7914 |
| Fixed radius / Rayon fixe | 16 | 29 | 7924 |
| No crossover / Sans croisement | 24 | 5 | 7940 |

The strongest evidence supports evaluating complementary routes. Only one held-out case selected the changed policy itself and strictly beat reset. Adaptive mutation and memory have **no established average advantage**. This is bounded local search. Human delight, voluntary replay rates and broad intelligence claims cannot be inferred.

Sur 7 969 situations inédites avec plusieurs choix, la recherche à six essais a battu la recherche directe 200 fois, perdu 88 fois et fait jeu égal 7 681 fois. Face à la remise à zéro, elle a gagné 22 fois et perdu 33 fois. Un seul cas a montré un gain strict sur cette dernière grâce à la sélection directe d’une stratégie modifiée et conservée. Les essais ne démontrent aucun avantage moyen de la mémoire. Les parties simulées ne mesurent ni le plaisir ni l’envie de rejouer.

## Delivery / Livraison

The HTML embeds the original generated artwork, instrumental loop and drawn playfield. The adjacent WebP is the gallery and link preview. A challenge fragment encodes a base-36 seed, level and ordered endpoint pairs. Invalid, noncanonical, impossible and over-8,000-character tapes are rejected. Overlength runs share the seed only. Storage is scoped to `game.omega.xi.bloom.1`. Changed or unreadable storage puts the game into session-only mode. Saves occur at completed moves. Earlier editions use their own paths and keys.

Local testing used Playwright 1.62.1 with Linux Chromium 158.0.8127.0 and GPU disabled. It exercised both languages, three executable prototypes, pause, audio, drag, keyboard, touch emulation, orientation, a complete loss, rewind, replay, saved game, damaged and blocked storage, reduced motion and file playback without HTTP requests. The gallery test checks the featured links in both languages at six viewport widths from 320 to 1280, then plays 28 advised moves with simulated touches perturbed up to 18 CSS pixels per axis on a 390-pixel screen. It verifies local notes, resumption, a competing save and quota failure. No physical phone, Safari, Brave or human panel is represented by this run.

**Optional playtest / Essai facultatif.** Let someone play unaided and stop whenever they like. Ask which turn they would change. The pause and result panels let them export their own notes and up to 100 session entries without sending anything. Separate independent starts, replays, practice and requested tests before counting voluntary rematches. Participants who leave without exporting are unobserved.

Laissez la personne jouer sans consignes et s’arrêter à sa guise. Demandez-lui quel coup elle changerait. Elle peut enregistrer ses observations et ses essais depuis la pause ou le bilan. Rien n’est transmis. Distinguez les revanches spontanées des essais demandés.
