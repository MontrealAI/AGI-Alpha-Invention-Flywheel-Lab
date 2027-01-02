# GAME Ω X · Star Atlas / Atlas stellaire

Play [English](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/atlas.html?lang=en) or [français](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/atlas.html?lang=fr). The original X game, films, links, saves and all nine earlier editions remain separate.

## Your first minute

All eight maps and three difficulties are available immediately. Tap **8 maps open** above the field or press **M**. On a large screen you can also choose a map directly from the charts. Select **Difficulty** to see the rules. In flight you can preview another start and close the panel to resume. Selecting Play starts over. Drag through gold, cross both lights on a ring and lift near your new sun to release a pilot. Guide points the ship at one target. P pauses.

After a win or a loss, **Next map** takes the pilots' learned speed estimates to the next layout. **Retry** repeats this exact start. **Remix** changes the seed on this map. The challenge link contains the starting memory, map, difficulty, seed and inputs. Watching never earns a personal best. Map choices and best times per difficulty stay on this device when storage is available.

## Votre première minute

Les huit cartes et les trois niveaux de difficulté sont accessibles dès le départ. Touchez **8 cartes au choix** au-dessus du jeu ou appuyez sur **M**. Sur grand écran, vous pouvez aussi sélectionner une carte directement dans l’atlas. Touchez **Difficulté** pour voir les règles. Pendant un vol, fermez l’aperçu pour reprendre la partie ou choisissez **Jouer** pour en commencer une autre. Glissez sur les étincelles dorées, reliez les deux phares d’un anneau, puis relâchez près du nouveau soleil pour libérer un pilote. Le bouton Guide dirige le vaisseau vers une cible. La touche P met le jeu en pause.

Après chaque partie, même en cas de défaite, **Carte suivante** transporte les vitesses apprises par vos pilotes sur un nouveau terrain. **Rejouer** rétablit les mêmes conditions de départ. **Variante de la carte** modifie la disposition des étincelles sur la même carte. Le lien du défi conserve aussi les gestes et la mémoire de départ. Regarder une reprise ne donne aucun record. Si le stockage local est accessible, les choix et les meilleurs temps par carte et par difficulté restent sur cet appareil.

| map | carte | play / jeu |
| --- | --- | --- |
| 1 Dawn | Aube | Classic opening / Départ classique |
| 2 Crown | Couronne | A travelling pulse holds a light / Une impulsion retient un phare |
| 3 Cascade | Cascade | Moving zigzag / Zigzag mobile |
| 4 Mirrors | Miroirs | Pulses across the gap / Impulsions entre deux triangles |
| 5 Orchard | Verger | Swaying fork / Bifurcation mobile |
| 6 Equinox | Équinoxe | Opposing relays / Relais en sens inverse |
| 7 Hourglass | Sablier | Sliding waist and diagonal pulses / Centre mobile et impulsions en diagonale |
| 8 Eclipse | Éclipse | Rotating formation / Formation en rotation |

Easy / Facile gives 30 s, slower lights and longer contact. Arcade gives 21 s at the original speed. Expert gives 12 s with shorter contact and faster lights. Four player-assisted suns put the remaining rings in pilots-only mode. Keep gathering gold and releasing pilots. The challenge is to wake all six with at least two entirely autonomous captures.

En mode Facile, vous avez 30 s, les phares ralentissent et le contact dure plus longtemps. Arcade reprend le rythme initial de 21 s. En mode Expert, les phares accélèrent et le contact est plus bref. Vous avez 12 s pour éveiller les six soleils, dont au moins deux sans votre aide. Dès que vous avez participé à quatre éveils, les autres anneaux sont réservés aux pilotes. Continuez à récolter les étincelles et à libérer des pilotes.

## Reproduce

Add `&map=2&level=easy` or `&map=8&level=expert` after the language query. The parameter values are the same in both languages. A shared replay fragment takes precedence. The isolated key is `game.omega.x.atlas.v1`. Missing or invalid input never writes another edition's storage. The archived film uses Dawn / Arcade. Long Easy replays extend the classic format past 504 ticks. Playback uses 24 simulation steps per second. Motion reduction keeps the gameplay geometry intact.

Run from this directory with Node 18 or later. The builder checks each hook into the pinned original sources and emits a self-contained offline HTML file. No network calls, external runtime assets or account are needed.

```sh
node build.cjs --check
node test.cjs --witnesses
node trial.cjs 16
# Optional, with @napi-rs/canvas 0.1.100 already available
node input.cjs
```

The source and publication checks exercise eight distinct layouts, every tick of all 24 idle trajectories, 24 solvable default starts, 96 exact replay comparisons, contact expiry, loss conditions and the original film outcome. The optional canvas input shim exercises both languages, map switching, difficulty, pause, recovery, damaged / blocked / full storage, keyboard, pointer, the film, long rounds and a copied challenge. It does not measure device speed or player sentiment.

### Simulated difficulty check

Each column uses the same 128 starts per difficulty, 8 maps × 16 seeds starting at 5385468 with stride 1699. The four scripts steer every 3, 7, 12 or 11 ticks, respectively. They differ in release choices, target selection and aim noise. Each cell is the number of wins. These are sensitivity checks. They cannot estimate human success, skill, comprehension or voluntary replay.

| level | frequent steering | coarse steering | high position noise | random pointing and lifting |
| --- | ---: | ---: | ---: | ---: |
| Easy | 128 | 128 | 128 | 48 |
| Arcade | 128 | 128 | 126 | 21 |
| Expert | 90 | 102 | 64 | 8 |

The frequent steering policy lost more often than the coarse policy on Expert. The results also show that Arcade was almost as forgiving as Easy for three scripts. The largest difference for random play was between Easy and Arcade. Winning traces demonstrate feasibility, not optimality. Replay comparisons use one runtime. Optional playtest notes export locally and require an explicit share by the tester.
