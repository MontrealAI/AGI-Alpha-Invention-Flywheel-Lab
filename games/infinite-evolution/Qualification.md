# Stellar Ascension · Qualification du jeu

**Infinite Evolution Arcade** · Cumulative fictional game value and fictional settlement only. No external inference, account, wallet, financial transaction, TEST activation or real SOV.

## Flight controls · Commandes de vol

Current standalone · 5,440,972 bytes · SHA-256 `00b3e05183f4fd42a7b05cf7ca87dcdf5e11b34390c077807a3f3327c3e54afb`

During two live Crown Sprints on [#666](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/pull/666), an extra Enter after delivery sometimes focused a card. That correctly protected against buying an upgrade too early. The document handler then ignored number keys because a button held focus. The [original](evidence/controls/before.json) ignored all six test choices. On the [corrected build](evidence/controls/after.json), keys 1, 2 and 3 bought the requested upgrade in each language with a different card focused. Each test reloaded the receipt before making its choice. Focus now follows the arrow keys. Tab and native button activation still work. [Site staging](evidence/controls/staging.txt) passed.

Two agents played the earlier release from its visible screens. The pink arc now says when to tap after adjusting it. **Echo duo** launches two loops with one action. The crown prompt adapts to touch. The receipt and sprint result explain that the pupil has taught a stronger pilot. The upgrade change does not alter accounting, physics or the pupil's search.

À la livraison, la touche Entrée peut placer le curseur sur une carte sans l’acheter. Même si une autre carte est sélectionnée, les touches 1, 2 et 3 fonctionnent maintenant. L’indication rose précise comment partir après avoir modifié la courbe. Un seul appui sur **Écho duo** lance les deux boucles. L’écran de réussite explique ce que l’élève a transmis.

[English campaign](evidence/controls/lineage-en.json) · [Campagne en français](evidence/controls/lineage-fr.json). Both earned the achievement on flight four, restored a paid receipt without a second payment and continued after the sixth purchase. The two gameplay films and the earlier test matrix below retain their original #666 hash.

### Does learning how to improve help?

In [256 matched experiments](evidence/controls/paired.json), each pupil flew eight times with competing harvests. The initial shape swept 18,254 stars in total. Learning the shape with a fresh search policy each time collected 30,300. Inheriting both geometry and search policy collected 30,707. Against the reset policy, inheritance won 170, tied 42 and lost 44. The largest effect was adapting the shape. The policy advantage averaged 1.34% in this test. Synthetic gestures, equal funding and game collision logic. These are star counts, with no effect on a player's score.

Sur 256 essais jumelés, l’élève qui a hérité du tracé et de la méthode de recherche l’a emporté 170 fois sur celui qui a conservé uniquement le tracé amélioré. Il y a eu 42 égalités et 44 défaites. Les essais utilisent des gestes simulés et ne rapportent aucun dollar fictif.

```sh
node build.cjs index.html
node tests/focused-cards.cjs index.html
node tests/lineage.cjs index.html
GAME_LANG=fr node tests/lineage.cjs index.html
node tests/paired.cjs
```

## Previous release · Édition précédente #666

HTML · 5,439,708 bytes · SHA-256 `7e63aabee97e531cb5882242a2b1ceef4280603941a0420cf0819be7fbef87e3`

[Preserved NOVA](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/pull/664) · [Compatibility change](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/pull/665) · [Failures and retests](evidence/retest.md) · [Mechanics](Loop-School.md) · [Economy](Market-results.md)

## The flight that matters

A funded loop produces a green pupil. The pupil’s actual catch changes the next search. A candidate must improve on both training and separate exam boards. It inherits a revised way of searching for its own successor. The game awards **∞ Full RSI** on a live catch after two successful improvements. The award is a game rule. It makes no claim about general AI.

Two independent, freshly seeded browser runs used keyboard inputs. Both reached the visible award at the fourth delivery, then completed six paid flights and entered the seventh. Each run checked a pending receipt after reload, the interrupted archive, exact capital purchases and the reloaded lineage. The simulator does not credit stars or experiments as sales.

| Observation | [English](evidence/lineage-en.json) | [Français](evidence/lineage-fr.json) |
| --- | ---: | ---: |
| Stars swept by pupil on flights 2 → 3 → 4 | 14 → 20 → 28 | 12 → 20 → 30 |
| First exam, same 384 targets per pair | 198 → 253 | 197 → 253 |
| Second exam, new targets | 254 → 283 | 253 → 300 |
| Third proposal | Rejected | Refusée |
| Six sales, simulated revenue | 95,309,795 | 136,332,070 |
| Operating costs | 22,444,421 | 29,227,465 |
| Net fictional US$ | 72,865,374 | 107,104,605 |
| Cash + capital at cost | 13,213,418 + 59,651,956 | 22,218,343 + 84,886,262 |

The two runs use different skies. A larger live catch can also reflect remaining stars, the board or the route. The [matched placement test](evidence/recursion.json) isolates the change in geometry. Over 88 identical desktop placements the three generations enclosed a total of 766, 1,026 and 1,264 stars. That is a sum of possible pickups at independent placements. It is not a flight score. The stress run included 94 rejected proposals. Disabling the pupil and flying again from the [same imported save](evidence/pupil-transfer.json) gave zero pupil pickups versus 26 enabled. The two controls retained exactly the same net US$1,506,957 until further delivery. Four inconsistent pupil records were refused. Files stored on a player’s device are not authenticated public records.

## Browser checks

Fresh, offline Linux processes. Touch is emulated. These runs use the same standalone bytes. The tests read balances and state for verification. The game itself records no analytics.

| Engine | English desktop | French touch layout | Active renderer observed |
| --- | --- | --- | --- |
| [Chromium 143](evidence/chromium.json) | 2 sales and purchases | 2 sales and purchases | p5 and Three.js, software WebGL |
| [Firefox 153](evidence/firefox.json) | 2 sales and purchases | 2 sales and purchases | p5 and Canvas 2D |
| [WebKit 26.5](evidence/webkit.json) | 2 sales and purchases | 2 sales and purchases | p5 and Three.js |

[First Flight](evidence/first.json) and [reversed languages](evidence/motion.json) cover the opening cues, guided and free turns, practice, echo, a second paid delivery and reload. [Campaign migration](evidence/ascension.json) includes a saved NOVA third generation, Split, repeatable daily courses and a synthetic standard controller. [Crown Sprint](evidence/sprint.json) plays the four deliveries, a boss, sharing preview and rematch. [Download](evidence/download.json) uses a local HTTP mirror. [Audio](evidence/audio.json) measures actual browser output. [Receipt interruption](evidence/continuation.json), [recovery](evidence/resilience.json) and [portable files](evidence/transfer.json) cover the older stuck screen, an actual WebGL loss and import with denied storage. [Injected faults](evidence/stellar-compat.json) remain separate from browser identities.

The compatibility matrix completed 32 of 32 offline runs. Sixteen configurations in two languages each reached generation 3 with two paid orders, no page errors and no external requests. It included the control and adverse cases. The SVG fallback completed both orders even without Canvas 2D. A private session that denies storage needs a player export to survive closure.

No acceptance from a real Mac Brave, Safari, physical iPhone or Android device, hardware controller, or human first-time player is inferred. The real Brave report still needs reproduction with default Shields. Two agents played a prior First Flight draft without a route guide, leading to [documented changes](evidence/retest.md). The tests do not measure delight, retention or virality.

### Local timing

[Wall-clock sampling](evidence/pacing.json) on the host’s headless Chromium, p5 without WebGL. JS heap excludes native allocations. Short flight windows are noisy. Motion latency ends when the first changed draw completes. A display or battery was not instrumented.

| View and mode | First draw, ms | Input to motion, ms | Flying frames/s | Frame interval p95, ms | JS heap in flight, MB |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1152 × 648 | 1,775 | 108 | 45.4 | 49.4 | 13.7 |
| 1152 × 648, reduced | 1,760 | 28 | 21.9 | 87.8 | 15.2 |
| 390 × 844 | 1,340 | 64 | 52.8 | 35.5 | 13.9 |
| 390 × 844, reduced | 649 | 76 | 26.3 | 42.6 | 15.3 |

The phone canvas fell from 683 × 1,477 to 390 × 844. Reduced mode trades frames and detail for less drawing. That can increase motion latency.

## Résumé en français

La boucle de départ est celle que tu traces. Grâce à un réinvestissement financé par une livraison vérifiée, un élève la reprend pour récolter des étoiles. Sa prise et les résultats de ses essais influencent la recherche de son successeur. Pour gagner sa place, celui-ci doit surpasser son maître à l’entraînement et sur des parcours inédits. Deux améliorations retenues et une prise en vol par le deuxième élève donnent la mention **∞ Autoamélioration complète**. C’est une réussite à l’intérieur du jeu.

Les deux parties ont atteint ce jalon au quatrième vol. Les deux propositions suivantes, une par partie, ont échoué. Les élèves en place ont conservé leur rôle. Les six livraisons et les réinvestissements ont été vérifiés jusqu’au début du septième vol. Les étoiles ne sont jamais comptées comme des ventes. Les dollars et les SOV sont fictifs, sans valeur monétaire et sans possibilité de conversion.

Les trois moteurs sous Linux ont réussi deux cycles dans les deux langues. Le transfert d’une partie en anglais vers une fenêtre tactile en français a préservé le solde et les apprentissages, même sans stockage local. Dans chacune des 32 exécutions de la matrice de compatibilité, deux commandes ont été payées et le troisième vol est devenu accessible. Les essais tactiles sont faits par émulation. Il reste à reproduire le signalement de Brave sur Mac et à vérifier Safari, les appareils mobiles physiques et une vraie manette. Il faut aussi observer de nouvelles personnes qui découvrent le jeu. Aucune note de plaisir n’a été attribuée.

## Reproduce

Use Node 24, Playwright 1.62.1 and browser binaries. Set CHROMIUM to the local Chromium executable if needed. Run browsers serially. The live game requires only the HTML. The tests generate fresh local receipts, so random campaign IDs, timings and results can vary.

```sh
node build.cjs index.html
node tests/recursion.cjs
node tests/lineage.cjs index.html
GAME_LANG=fr node tests/lineage.cjs index.html
node tests/pupil-transfer.cjs index.html
node tests/first-flight.cjs index.html shots
node tests/sprint.cjs index.html
ROUNDS=2 WEBGL=1 node tests/arcade.cjs index.html
ROUNDS=2 ENGINE=firefox node tests/arcade.cjs index.html
ROUNDS=2 ENGINE=webkit node tests/arcade.cjs index.html
node tests/pacing.cjs index.html
node tests/resilience.cjs index.html
node tests/continuation.cjs index.html
node tests/transfer.cjs index.html
node tests/audio.cjs index.html
node tests/download.cjs index.html
CASES=render,capture,noOptional,no2d,lostFrame,delayed,default,nullGL,throwGL,noP5,deny,quota,noAudio,images,reduce,throttle node tests/compat.cjs index.html compat.json
node tests/field-match.cjs .
node tests/markets.cjs
node tests/market-replay.cjs
```

See the [build notes](README.md) for the ordinary game tests and movie recorder. With the captures available, use `node tests/share-film.cjs films en media` and repeat with `fr`. The [English](evidence/film-en.json) and [French](evidence/film-fr.json) event logs and [English](evidence/clip-en.json) and [French](evidence/clip-fr.json) encoding checks connect the footage to the game hash. Filming uses controlled simulation time, edited selections and the game’s own recorded sound events.
