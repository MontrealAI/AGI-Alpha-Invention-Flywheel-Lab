# GAME Ω v8.8.8 ∞ · Beat My Echo / Défie mon Écho

[Watch 36 seconds](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?film=1&lang=en) · [Voir la bande-annonce](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?film=1&lang=fr) · [Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=fr) · [Offline HTML](../../docs/research/infinite-evolution/index.html) · [First Star Ω](../../docs/research/infinite-evolution/first-star/)

![A single star contested by two small pilots](../../docs/research/infinite-evolution/echo.png)

[One more round · Encore une partie](ONE-MORE-ROUND.md) · [Original 8.8.8](../../docs/research/infinite-evolution/echo-888/index.html)

## One stroke becomes two minds

Circle a star. Lift to close. Your first loop creates an opponent. Grab stars inside its outline as it turns mint. After 11 seconds it splits. The last six seconds count double. Win or lose, put both minds to work. Sweep through stars on one side of the sun and lift. Your old rival has to get home safely. Gold starts a construction order. Mint invests in alternative routes. On a blocked return, try changing where the handoff happens. See the first orbit, the parents of a discovery and the energy ledger under Ω.

Entoure une étoile. Lève le doigt pour fermer la boucle. Ton tracé crée un rival. Vole ses étoiles quand le contour rose vire au vert. Au bout de 11 secondes, ton rival se dédouble. Les six dernières secondes valent le double. Peu importe qui gagne, formez une équipe. Relie des étoiles d’un côté du soleil et lève le doigt. Ton ancien rival doit trouver un chemin de retour. Pars d’une étoile dorée pour construire ou d’une étoile verte pour explorer davantage de routes. Si le retour est bloqué, déplace le point de rencontre. La commande Ω révèle ta première boucle, les parents de chaque invention et le bilan énergétique.

Arrows select and Space draws. P pauses. The assisted keyboard path is deliberately simpler than freehand. Les flèches permettent de choisir une cible. Espace trace une boucle ou un arc. P suspend la partie.

## Play a friend

At the end of a duel, choose **Challenge a friend**. The fragment holds a seed and 19 characters encoding the learned policy, including 12 silhouette measurements. It carries no contact details, raw strokes, account, score or economic balance. A visitor faces the encoded rival on the same sky. Their successful strokes train the next rival to send back. Changing the code creates a different challenge. This is a local simulation with no authenticated leaderboard. Each duel can export a PNG or a silent highlight where canvas recording is supported. No analytics, purchases, automatic posting or sign-in. Sound starts on request. Prior saves stay in their original namespaces. The new session lives in memory. Export the lineage before closing the tab to retain a research record.

Après un duel, choisis **Défier un ami**. Le lien contient le ciel et la stratégie de ton rival. La personne qui le reçoit joue contre cet Écho et peut t’envoyer le sien. Aucun envoi automatique. La partie reste en mémoire tant que tu gardes l’onglet ouvert. Tu peux exporter la lignée pour en conserver la trace.

## Rebuild

From this directory using Node 20+ and the repository's Python environment, run

```sh
node build.cjs --check
node tests.cjs
node smoke.cjs
node transfer.cjs
python3 ../../tests/test_research_site.py InfiniteEvolutionTests
```

Use `node build.cjs` to rebuild the single file. All rendered actors and trails are procedural. The illustration is original generated artwork. The sky and music are from the First Star release. The static site test also reconstructs the complete HTML independently. The interface exercise stubs canvas and the DOM. It does not test pixels, input hardware, audio or browser compatibility.

## What changed in the game

- A moving constellation has a cooldown per star. Capturing a cluster removes that opportunity for both parties. A release in the last 0.6 seconds of a rival's approach cancels that particular move and earns an interception. The reward cap, line-length budget and moving hazards make each release a decision.
- A pupil searches 45 candidate shapes per plan before a single-star fallback, using a direction, reach, timing and target preferences learned from valid strokes. Its twin rotates the signature and reverses its turn direction. A live challenger learns after each catch. Incoming policies stay fixed so a friend faces the actual transmitted rival.
- Both scores fund bootstrapping. One complete cooperative orbit opens one production period. A share of installed collection plus the bootstrap supply sets a bounded energy budget. Verified star contacts determine the usable fraction, the forge limits installation and investment changes future search or construction capacity. Imported challenges cannot import resources. A failed or interrupted circuit pays nothing. Harvest equals spent plus reserve. No output accrues from idle time.
- In the fictional Type II scenario 4,096 groups cover 100% of modeled stellar output. It is a game abstraction. There is no estimate of time, engineering feasibility, wealth or intelligence in the real world. The city, forge, discovery policy and account are separate. Successors combine two silhouettes and a newly verified circuit. Research permits a splice between safe fragments, with the whole resulting route checked again. The handoff position, exploration width and radial bias adapt. A new star inherits the final silhouette with a fresh resource pool.
- Design references in the public collection include [Transformational Intelligence](../../docs/research/transformational-intelligence.html), [Learning to Build](../../docs/research/learning-to-build-v1.1.0.html), [Beyond the Production Frontier](../../docs/research/beyond-the-production-frontier.html) and [Invent the Economy](../../docs/research/invent-the-economy.html). The game does not reproduce the papers’ experiments.

## Evidence and limits

`study.json` records V8 simulations. The development duel suite uses 24 shared skies for each of eight policies. Early fixed-position looping won 21/24, prompting longer star recovery and a second flyer. The current camper won 0/24, a rotating medium-speed policy 10/24, a timed interceptor 23/24 and the simple attack policy 24/24. An aggressive policy targeting every announced cluster remains very strong. These are synthetic inputs on development seeds. There is no human retention or virality result.

The solar suite alternates two factory and lab preferences on 24 separate seeds across three world settings. It includes invalid strokes, duplicate submission, endpoints, hazards, accounting, replay, idle time and full installation. In 410 matched eligible states on the research path we also score a feasible return as one plus additional stars, a blocked return as zero. The inherited relay search earned 3,019 versus 2,662 for direct full-curve search and 3,051 for a relay resetting the preferred handoff to the midpoint. There were 201 wins and 52 losses against direct search, with two returns where direct search failed. Candidate counts match. Fragment ranking takes extra work and elapsed CPU is not matched. Samples share histories, use states reached by the inherited arm and do not establish superiority over a strong unrestricted optimizer. The reset control is better in aggregate. No claim of general intelligence follows.

[Earlier evidence and negative results](../first-star/README.md) remain separate. To playtest, send someone just a challenge link. Watch whether they can start unaided, intercept a star, complete a joint orbit and voluntarily send a return challenge. Ask what they think their Echo learned. Record failures and time to first action with consent. No automatic telemetry.

## A second transfer check

`transfer.json` is a follow-up on 36 separate seeds with a mixed starting policy. All 36 reach the modeled destination. On the 459 eligible frozen states, the inherited planner scored 3,376. Direct curves scored 3,046, a midpoint-reset relay 3,394, a circular profile 3,381, and the reset of offset, exploration width and handoff 3,640. The last control retains the silhouette and the enabled action set. The data suggest that access to relay construction is more useful here than carrying every learned setting forward. The full reset of those settings leads in every reported generation band. This is a negative transfer finding and a starting point for better controllers.

## Premiere

The optional 36-second bilingual film replays directed inputs through the actual game engine on seed 31547. It cuts forward in the duel and accelerates construction. Each handoff, interception and installation comes from the same simulation used in play. Tap the stage to face the demonstrated rival. A hosted edition can also load the new end image. The single offline file uses the simulated solar finale without needing a network. Sound is opt-in. In reduced motion, press Play to start the film.

**English post**

I drew a loop. It came back and stole my stars.

24 seconds later, we were building a civilization together.

Can you beat the little machine from the trailer? 🌌♾️

https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=en#e1.ocb.gggggggggggg0ola3ta

**Publication en français**

J’ai tracé une boucle. Elle a pris vie et m’a volé mes étoiles.

24 secondes plus tard, on bâtissait une civilisation ensemble.

Peux-tu battre le petit robot de la bande-annonce? 🌌♾️

https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=fr#e1.ocb.gggggggggggg0ola3ta
