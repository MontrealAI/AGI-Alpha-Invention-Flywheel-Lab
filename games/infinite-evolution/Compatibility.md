# Stellar Ascension

On the same origin, a new Stellar campaign can copy a valid NOVA campaign once. Your NOVA slot stays available. The campaign, practice, each dated sky and each Crown Sprint course use separate saves. If a private window or a local file has no storage, use the export control below. A receipt can survive an interrupted upgrade even when the animation never played.

Sur le même site, une nouvelle partie peut reprendre une sauvegarde NOVA valide sans l’écraser. Ta campagne, ton entraînement, chaque ciel du jour et chaque parcours du Sprint royal ont leur propre sauvegarde. Si ton navigateur ne peut rien enregistrer, exporte ta partie avant de quitter. Un achat en attente reste accessible même si l’animation a été interrompue.

# NOVA · Browser compatibility · Compatibilité

The first flight now starts on DOM readiness. WebGL and p5 can join once the document finishes loading. If a jewel renderer fails, Luma keeps flying on Canvas 2D. A simpler SVG view takes over if even the drawing surface is unavailable. A missed frame can recover while the tab is visible. Flight controls tolerate refused pointer capture. No browser privacy setting needs to change. The game never requires access to pixel readback.

Le vol commence dès que la page est prête à recevoir les commandes. Les effets 3D sont facultatifs. Si le navigateur refuse la capture du pointeur, tu peux quand même diriger Luma. Si le rendu 3D échoue, le jeu continue en 2D. Au besoin, une version simplifiée en SVG prend le relais. Garde tes réglages de confidentialité.

## Take your flight with you

If your browser can’t save progress, use **Pause → Export save** before reloading, changing devices or closing the tab. Check that a `Luma-….json` file reached your downloads. Keep it with the game HTML. The HTML alone contains no personal progress.

Open the same edition, mode and sky. Choose **Pause → Import save**, select your JSON file, then check your delivery count, fictional net value and any pending upgrade. Choose **Replace this run** to continue or **Cancel** to keep your current flight. Export the current flight first if you want both. Restoring replaces the run. Balances never merge. If browser storage remains blocked, export again after playing.

Game only. All US dollar amounts and SOV are fictional and have no monetary value. There is no investment, redemption, monetary right or live blockchain transaction.

## Emporte ta partie

Si ton navigateur ne peut pas sauvegarder ta progression, choisis **Pause → Exporter la partie** avant de recharger la page, de changer d’appareil ou de fermer l’onglet. Vérifie qu’un fichier `Luma-….json` figure dans tes téléchargements. Garde-le avec le fichier HTML du jeu. Le fichier HTML seul ne contient pas ta progression.

Ouvre la même édition, dans le même mode et sous le même ciel. Choisis **Pause → Importer une partie**, sélectionne ton fichier JSON et vérifie le nombre de livraisons, la valeur nette fictive et toute amélioration en attente. Choisis **Remplacer cette partie** pour reprendre le vol sauvegardé ou **Annuler** pour garder la partie en cours. Pour conserver les deux, exporte d’abord ta partie en cours. La partie importée la remplace. Les soldes ne s’additionnent jamais. Si le stockage reste bloqué, exporte de nouveau ta partie après avoir joué.

Il s’agit uniquement d’un jeu. Les dollars américains et les SOV sont fictifs et sans valeur monétaire. Le jeu ne donne lieu à aucun placement, remboursement, droit pécuniaire ni transaction réelle sur une chaîne de blocs.

## Reproduce the checks

Run from this directory with Node.js 24 and Playwright with its browsers installed. The game itself requires only the HTML. The last three commands use ordinary browser time.

```sh
node build.cjs index.html
node tests/compat.cjs index.html
CASES=render,capture,default,nullGL,throwGL,noP5,deny,quota,noAudio,images,reduce,throttle node tests/compat.cjs ../../docs/research/infinite-evolution/nova/index.html
node tests/transfer.cjs index.html
node tests/continuation.cjs index.html
node tests/resilience.cjs index.html
```

The third command is a negative control against the [original release](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/tree/50782a0264c2fa19ce506d1cd57f92a4f86d1816/games/infinite-evolution). Four expected failures in [its trace](evidence/664-faults.json) are the very first 3D draw throwing and the pointer capture call throwing, in English and French. [Read the new trace](evidence/compat.json). Each case checks the game notice, two verified deliveries, cash plus capital, two upgrade purchases and reload. The additional no2d case denies every canvas context. The matrix uses a fixed seed and Playwright's browser clock. The transfer test checks the separate file recovery path when browser storage is denied. The game uses the existing NOVA save slot, schema and economy. This patch preserves the original release bytes at the nova/ subdirectory. Both versions of NOVA share that slot on the same origin.

These injected failures are reproducible in Linux Chromium. A player reported a failure in macOS Brave, but the report contained no version or console trace. The specific cause remains unknown. Brave with default Shields, macOS Chrome and Safari, physical iPhone and Android still need independent device confirmation. No claim about a particular browser follows from simulating a fault.

Ces essais reproduisent deux pannes provoquées dans Chromium sous Linux. La cause de l’incident signalé dans Brave sur Mac reste à confirmer. Le rapport ne certifie aucun appareil mobile physique.

| Standalone HTML | SHA-256 |
|---|---|
| NOVA #664 | d4d9ad92c0ae4cf8e036f33ea913c5e72e44cfc3361eded9f799bad4dac9a02b |
| NOVA compatibility | 57297c007d125ae7ee02fc581fd9f8f14be5fcacba28e70065a40a36d3bffba7 |

## Qualification log

The full first candidate matrix completed 25 of 26 profiles. A Chromium page process crashed during the English reduced-motion profile. The other reduced-motion profile completed. A separate first run of the transfer script also reported a page crash before its first export. These events had no JavaScript exception trace. The cause has not been isolated. Preserve the initial results and repeat in fresh processes, including the transfer path with WebGL disabled. Keep these failures distinct from the two intentionally injected exceptions above. [Context-loss and recovery trace](evidence/context-recovery.json).

```sh
CASES=reduce node tests/compat.cjs index.html
```

## Isolated repeats of the NOVA candidate

The initial reduced-motion crash did not recur in the [fresh two-language run](evidence/nova/reduced.json). [File recovery](evidence/nova/transfer.json) with WebGL disabled succeeded from denied English desktop storage to a denied French touch layout and then to a clean persistent profile. The pending receipt was restored, an upgrade was purchased, the invested balance survived reload, and invalid or cancelled imports left the ledger unchanged. The initial crashes have no confirmed cause.

[Chromium 143](evidence/nova/chromium.json), [Firefox 153](evidence/nova/firefox.json) and [WebKit 26.5](evidence/nova/webkit.json) completed two full orders and purchases in English desktop and the French touch layout. These were separate Linux engine processes with no HTTP dependency. Chromium used the supplied SwiftShader test configuration. The Firefox and WebKit repeats used reduced browser process/compositing settings in this test host. See also the [first Firefox run](evidence/nova/firefox-first.json), [first WebKit run](evidence/nova/webkit-first.json) and [interrupted purchase test](evidence/nova/continuation.json). These are browser-engine tests, with no inference about the identity or settings of the player’s device.

Pour NOVA, les reprises isolées dans Chromium, Firefox et WebKit sous Linux ont franchi les deux premières livraisons et les deux achats. Le fichier de sauvegarde a permis de reprendre une partie après un refus de stockage. Les rapports des premiers essais demeurent accessibles. Un véritable essai de Brave sur Mac reste à faire.

Run the NOVA commands above against a checkout of [the compatibility commit](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/tree/3b655de348d9db49da2f5c82b4260fa20841e04e/games/infinite-evolution). The parent directory in the new edition contains the Stellar Ascension tests.
