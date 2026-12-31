# Infinite Evolution · Évolution infinie

**α × Ω = ∞** · ALPHA GENESIS FLYWHEEL Ω × SOVEREIGN Ω

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=fr) · [Research](Research.md) · [Economy](Economy.md) · [Launch copy](Launch.md)

![Luma in the ginkgo gardens](assets/poster.webp)

Tap three gold leaves. Visit the lab, the proof crystal and the Ω gate. A fast streak grants a shield. Dash into a red storm to clear it and immediately recharge. Read the next forecast before you pick an upgrade. Every fifth confirmation goes missing. Recover it without billing the buyer twice.

Touche trois feuilles dorées. Passe au labo, fais vérifier ton invention au cristal, puis livre-la au portail Ω. Ramasse les feuilles à toute vitesse pour obtenir un bouclier. Fonce dans une tempête avec Élan pour la dissiper et te recharger aussitôt. Consulte les prévisions avant de réinvestir. Toutes les cinq livraisons, retrouve le reçu aux archives sans facturer le client une deuxième fois.

| Control | English | Français |
| --- | --- | --- |
| Tap, click, swipe, drag | Fly | Voler |
| ↑ ↓ ← → · WASD | Steer | Piloter |
| Enter | Fly to the nearest objective with the playfield in focus | Viser la cible la plus proche quand la zone de jeu a le focus |
| Space | Dash | Élan |
| Tab · Enter | Select and activate a control | Sélectionner et activer une commande |
| P · Esc | Pause, then Esc to return | Pause, puis Échap pour revenir |
| HD · 8BIT | Switch worlds | Changer de style |

Use the book for exact figures and the pause menu for a local copy, reduced motion, settings and sharing. Saving depends on local storage in the same browser and origin. Downloaded copies may have separate or unavailable storage. A restart clears the campaign and keeps your best. A stale tab stops writing if it sees a newer save.

Ouvre le carnet pour consulter les montants exacts. Le menu de pause permet de télécharger le jeu, de réduire les animations et de partager ton pointage. La sauvegarde dépend du stockage local du navigateur et de l’adresse de la page. Une copie téléchargée peut avoir sa propre sauvegarde ou ne pas pouvoir en créer. Recommencer efface la partie et conserve ton record.

All amounts are fictional. Game SOV has no cash value, conversion or payment capability. No account, backend, AI service, blockchain, tracking, wallet, real payout or paid asset is involved. Les montants sont fictifs. Les SOV du jeu n’ont aucune valeur monétaire et ne permettent ni conversion ni paiement réel.

## Build and verification

From this folder, use a modern Node.js runtime with BigInt and structuredClone. No installation is needed to play. The HTML includes all visual assets used during play, fonts, JavaScript and notices. The two promotional illustrations are separate.

```sh
node build.cjs index.html
node tests/economy.cjs
node tests/routes.cjs
PROFILES=desktop,phone,webglOff,bare ROUNDS=3 node tests/browser.cjs index.html
PROFILES=journey ROUNDS=22 node tests/browser.cjs index.html
```

The browser suite needs Playwright and Chromium. Set CHROMIUM to an installed executable if required and SHOTS to an optional screenshot directory. Browser seeds vary. The seven-policy economic suite and the movement harness use fixed seeds. The latter replays actual movement and ledger logic with a simulated DOM. Results live in [evidence](evidence). The browser suite uses fresh offline contexts at desktop and emulated touch sizes. It also samples an actual WebGL crystal, exercises p5-only and plain Canvas fallback, corrupts saved totals and checks every observed receipt. Frame sampling describes the test machine only.

To reproduce the checked-in publication from the repository root, run the following.

```sh
node games/infinite-evolution/build.cjs /tmp/infinite-evolution.html
cmp /tmp/infinite-evolution.html docs/research/infinite-evolution/index.html
cmp games/infinite-evolution/assets/poster.webp docs/research/infinite-evolution/poster.webp
python3 -m unittest discover -s tests -p test_research_site.py -k InfiniteEvolutionTests
```

Only the HTML and poster are added to the Pages output. The original hand-drawn sprite frames live in src/pixel.js. The painted actors, scenery and promotional artwork were created with OpenAI image generation. See [software credits](licenses/0-Notices.txt), [pixel font](licenses/pixel-OFL.txt) and [all licences and p5 source](licenses/). No TEST or production configuration is used.
