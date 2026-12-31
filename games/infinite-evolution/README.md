# Infinite Evolution Arcade · Évolution infinie Arcade

[Browser compatibility and save transfers · Compatibilité et transfert des sauvegardes](Compatibility.md)

**α × Ω = ∞** · ALPHA GENESIS FLYWHEEL Ω × SOVEREIGN Ω

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=fr) · [Research](Research.md) · [Economy](Economy.md) · [Launch copy](Launch.md) · [Game notice · Avis sur le jeu](NOTICE.md)

![Luma in the ginkgo gardens](assets/poster.webp)

## Intelligence Field Ω

**Draw a loop.** Cross Luma’s bright trail. Stars inside charge the lab, seeds bloom and rivals caught in the loop disappear. Your last loop becomes a second pilot on the next flight. Aim for a blue bolt or string together 18 stars to blaze through enemies. Every fourth flight, loop the crowned machine or dash through it. Losing three hearts can cost stars or a second proof. Only verified deliveries pay.

Fly close to a seed. Luma’s field wakes it up. Bloom three gardens to create a triangle of shelter, then power the lab, verify the invention and deliver at Ω. Press Split or F from your third flight to grow a distant garden while you fly elsewhere. Buy smarter tools. At the edge of the stellar gardens, twelve collector sectors wait for power and a working network.

## Champ d’intelligence Ω

**Trace une boucle.** Recoupe la traînée de Luma. Les étoiles captées alimentent le labo, les graines éclosent et les adversaires encerclés disparaissent. Au prochain vol, un double de Luma refait ta dernière boucle. Attrape un éclair bleu ou enchaîne 18 étoiles pour foncer sur tes rivaux. Tous les quatre vols, encercle la machine couronnée ou traverse-la avec un élan. Si tu perds trois cœurs, tu risques de perdre des étoiles ou de devoir refaire la vérification. Seules les livraisons vérifiées rapportent des gains fictifs.

Approche-toi d’une graine. Le champ de Luma la réveille. Fais fleurir trois jardins pour créer un triangle à l’abri des tempêtes, alimente le labo, fais vérifier ton invention et livre-la au portail Ω. Dès le troisième vol, appuie sur Diviser ou sur F pour cultiver un jardin au loin pendant que tu voles ailleurs. Réinvestis tes gains. Aux confins des jardins stellaires, douze secteurs de capteurs attendent leur source d’énergie et leur réseau.

| Control | English | Français |
| --- | --- | --- |
| Tap, click, swipe, drag | Fly | Voler |
| ↑ ↓ ← → · WASD | Steer | Piloter |
| Enter | Fly to the nearest free objective with the playfield in focus | Viser la cible libre la plus proche quand la zone de jeu a le focus |
| F · Split | Choose a remote seed | Choisir une graine à distance |
| Space | Dash | Élan |
| 1 · 2 · 3 | Buy one of the three upgrades and fly on | Choisir une des trois améliorations pour poursuivre le vol |
| Tab · Enter | Select and activate a control | Sélectionner et activer une commande |
| P · Esc | Pause, then Esc to return | Pause, puis Échap pour revenir |
| HD · 8BIT | Switch worlds | Changer de style |

**Eight flights.** How much net value can you earn in your first eight deliveries? Choose Pause → Start over → Replay this sky for another attempt with the same starting conditions. Each attempt starts from zero. Your past score is a target, with no cash or equipment carried over. You can also keep flying toward the star.

**Huit vols.** Quel bénéfice peux-tu réaliser en huit livraisons ? Dans Pause → Recommencer → Rejouer ce ciel, tente de battre ton record dans les mêmes conditions de départ. Tu repars de zéro, sans argent ni équipement supplémentaire. Tu peux aussi poursuivre ton voyage vers les étoiles.

Use the book for exact figures and the pause menu for a local copy, reduced motion, settings and sharing. Saving depends on local storage in the same browser and origin. Downloaded copies may have separate or unavailable storage. A restart clears the campaign and keeps your overall records. A stale tab stops writing if it sees a newer save.

Ouvre le carnet pour consulter les montants exacts. Le menu de pause permet de télécharger le jeu, de réduire les animations et de partager ton pointage. La sauvegarde dépend du stockage local du navigateur et de l’adresse de la page. Une copie téléchargée peut avoir sa propre sauvegarde ou ne pas pouvoir en créer. Recommencer efface la partie et conserve ton record.

All amounts are fictional. Game SOV has no cash value, conversion or payment capability. No account, backend, AI service, blockchain, tracking, wallet, real payout or paid asset is involved. Les montants sont fictifs. Les SOV du jeu n’ont aucune valeur monétaire et ne permettent ni conversion ni paiement réel.

## Build and verification

From this folder, use a modern Node.js runtime with BigInt and structuredClone. No installation is needed to play. The HTML includes all visual assets used during play, fonts, JavaScript and notices. The two promotional illustrations are separate.

```sh
node build.cjs index.html
node tests/economy.cjs
node tests/allocation.cjs
node tests/spatial.cjs
node tests/stellar.cjs
node tests/routes.cjs
node tests/weave.cjs
node tests/continuation.cjs index.html
node tests/audio.cjs index.html
node tests/labels.cjs index.html
PROFILES=desktop,phone ROUNDS=5 WEBGL=1 node tests/arcade.cjs index.html
ENGINE=firefox node tests/arcade.cjs index.html
ENGINE=webkit node tests/arcade.cjs index.html
PROFILES=desktop ROUNDS=32 node tests/arcade.cjs index.html
node tests/resilience.cjs index.html
node tests/engines.cjs index.html
PROFILES=desktop,phone,webglOff,bare ROUNDS=3 node tests/browser.cjs index.html
PROFILES=journey ROUNDS=32 node tests/browser.cjs index.html
```

The default arcade is covered by weave, arcade and continuation. The garden ruleset at `?mode=garden` isolates growth, delivery, recovery and rendering in the other browser tests. The browser suite uses Playwright 1.62.1, Chromium, Firefox and WebKit. The engines test needs the Playwright Firefox and WebKit builds, or select one with ENGINES=firefox or ENGINES=webkit. Set CHROMIUM to an installed executable if required and SHOTS to an optional screenshot directory. Browser seeds vary. The seven-policy economic suite and the movement harness use fixed seeds. The latter replays actual movement and ledger logic with a simulated DOM. Results live in [evidence](evidence). The browser suite uses fresh offline contexts at desktop and emulated touch sizes. It also samples an actual WebGL crystal, exercises p5-only and plain Canvas fallback, corrupts saved totals and checks every observed receipt. Frame sampling describes the test machine only.

To reproduce the checked-in publication from the repository root, run the following.

```sh
node games/infinite-evolution/build.cjs /tmp/infinite-evolution.html
cmp /tmp/infinite-evolution.html docs/research/infinite-evolution/index.html
cmp games/infinite-evolution/assets/poster.webp docs/research/infinite-evolution/poster.webp
python3 -m unittest discover -s tests -p test_research_site.py -k InfiniteEvolutionTests
```

Only the HTML and poster are added to the Pages output. The original hand-drawn sprite frames live in src/pixel.js, src/rivals.js and src/bloom.js. The simulation in src/field.js is separate from the lighting and collector rendering in src/glow.js. The painted actors, scenery and promotional artwork were created with OpenAI image generation. See [software credits](licenses/0-Notices.txt), [pixel font](licenses/pixel-OFL.txt) and [all licences and p5 source](licenses/). No TEST or production configuration is used.

## Sound and privacy

The eight original Sound effects in `assets/pulse.wav` form a 22,050 Hz mono sample bank. A star chain raises the pickup pitch, the warning follows a rival’s direction in stereo and an echo has its own reply. The mixer starts after a gesture. Muting stops active voices, persists locally and leaves all visual cues available. No microphone or recording permission is used. [Audio test](evidence/audio.json) measures the outgoing browser mix. [First sale regression](evidence/sale-review.md) covers the interrupted receipt screen.

Les huit effets originaux sont intégrés au fichier. Quand tu enchaînes les étoiles, le son devient plus aigu. En stéréo, tu peux entendre de quel côté arrive un adversaire. L’écho a sa propre voix. Coupe le son en tout temps avec le haut-parleur. Les indices visuels restent affichés. Le jeu n’utilise pas le micro.
