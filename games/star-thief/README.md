# GAME Ω VIII · STAR THIEF / VOLEUR D’ÉTOILES

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/star-thief/index.html?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/star-thief/index.html?lang=fr) · [Take the controls](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/star-thief/index.html?lang=en&film=1) · [Change la fin](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/star-thief/index.html?lang=fr&film=1)

Drag for gold, cut through a pink star to steal it and everything behind it, then release to sprint home. A tap makes one round trip. First to eight at the sun wins. Both players help grow its safe radius. A short shield prevents an immediate return steal. The pink dashes reveal Nyx’s target. Your old flight is dotted white after a rewind. Each rematch starts with Nyx’s eight surviving families. A rewind instead restores both players, including Nyx’s memory, at the chosen instant. No auto-rematch.

Glisse pour attraper les étoiles. Traverse une étoile rose pour la voler avec toutes celles qui la suivent. Relâche pour foncer vers le soleil. Une simple pression suffit pour un aller-retour. Il faut déposer huit étoiles pour gagner. Les deux pilotes agrandissent ensemble la zone sûre. Le bouclier bleu te protège brièvement. Les pointillés roses indiquent la cible de Nyx. Les pointillés blancs montrent ton ancien trajet. La revanche conserve les familles de pilotes de Nyx. Revenir en arrière rétablit aussi la mémoire de ta rivale à cet instant.

Arrow keys steer. Space or releasing all arrows returns home. H opens the guide. Audio is opt-in. Reduced motion follows the OS and can be changed in help. Save the standalone HTML with the help button. Flight, music, replay and local search work offline. A network connection is needed for remote links and the separate videos. An optional local record keeps the last completed run under omega.star-thief.8.1. Blocked storage and invalid records disable writes. No legacy save is read. No account, telemetry, real assets, financial rights or payments.

Flèches pour piloter. Espace ou relâchement des flèches pour rentrer. H pour l’aide. Le son est facultatif. L’aide permet de réduire les animations et d’enregistrer le jeu hors ligne. Les liens publics et les vidéos nécessitent Internet. Le dernier vol terminé peut rester sur cet appareil. Aucun ancien fichier de sauvegarde n’est lu. Aucun compte, suivi, actif réel, droit financier ni paiement.

## The two endings

Sky 3571251. Two simulated routes share the first 303 fixed ticks, including every forecast, before diverging. The first loses 5–9. The alternate reaches 7–7, loses the final star on tick 558, steals it back on 593 and wins 8–7 on 623. The film re-frames and retimes the actual renderer. The backward section runs the first recording in reverse. Both tapes are in film.json. The copy in the film narrates the gold pilot’s point of view. The actors are simulated. No human playtest is implied.

[English MP4](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/star-thief/EN.mp4) · [MP4 français](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/star-thief/FR.mp4)

## Reproduction

Run in games/star-thief with Node 24.24. No packages required for build, simulation or verification.

```sh
node build.cjs --check
node feature.cjs
node lab.cjs 48
node qualify.cjs 64
node held.cjs
```

Run node build.cjs to reconstruct the HTML. Future editions require a fresh path. The optional node play.cjs uses @napi-rs/canvas 0.1.100 to operate the actual inline game with synthetic events and a DOM shim. It does not launch a browser. For the animated cuts use bash render.sh with that same canvas module, DejaVu Sans, Python, NumPy 2.3.5 and FFmpeg 7.1.6 with libx264. The artwork and original score are supplied as production assets. Video bytes can vary with platform and encoder. The HTML and input tapes are checked byte for byte or by exact decoded values.

## What the tests establish

- Three controls, eight automated profiles, 48 worlds per cell in lab.json. Mode 0 manually returns, mode 1 sprints home on release and mode 2 shoots individual stars home. Mean multi-star cuts were about 0.75, 0.56 and 0.19. Manual return had more such cuts. Release keeps the one-gesture rescue and a clear pause at home. The earliest and slower prototypes are historical observations in evidence/first.json and slow.json, with different timings and sampling.
- evidence/study.json contains 512 exact full-state replays and link round trips over 64 skies. All 15 token identities were conserved at 275,401 ticks. The run columns are win fraction, completion fraction, active seconds, gold and pink bank totals, steal events, any gold pickup and improved training fits. Threats include camping, a fixed target and aggressive interception. A precision controller won 52/64 and a noisy controller 42/64. A slow collector won 12/64. The stationary and home-camping profiles won none. All profiles know game state. These are engineering probes, not first-action comprehension or sentiment.
- A bounded search verified a winning alternative in 72 of 74 tested losses for the noisy and slow profiles. The test uses four continuations per candidate prefix, the game up to seven. No forecast or trajectory is promised before actual verification. Exceptionally long invitations share the seed and starting pilots only. Links are reproducible scenarios, not authenticated leaderboards.
- Every 30 active ticks after warmup Nyx evaluates twelve four-weight policies in each of eight families. Variation includes recombination, a bounded inherited proposal radius and an unchanged parent. Targets use actual observations 24 ticks later. Selection sees only completed observations. A short history penalizes departures from inertia. Nyx uses the winning forecast when pricing targets. Improvements on past cases may regress on future turns.
- The design run in evidence/unregularized.json had high forecast error. After changing the estimator, a separate transfer study in evidence/transfer.json used 64 disjoint training and test pairs. Each alternative sees the same observed route and rival targets. The shared search budget is 96 trials per update. Frozen and inertia predictions ignore the shadow search. Lower error in arena units is better. Adaptive search 36.70, fixed proposal radius 36.77, reset 37.26, no crossover 36.91, random proposals 36.99, trained frozen 35.45, inertia 34.90, position replay 63.75. The 0.074 advantage over fixed radius is below one paired standard error (0.212). This does not establish an advantage over strong alternatives. These are prediction tests, not proof of better win rates, general intelligence or human enjoyment.

## One more round / Encore une partie

Invite a player to try a fresh sky without instructions. Let them stop freely. Record the first action, first bank, whether they understand theft and whether they choose to play again before any prompt. Ask what surprised them only afterward. Then offer the recorded fork and one new sky to test transfer. Report invited runs separately. The flight log counts local choices on first input, excludes playback and never sends results. A count by itself cannot establish motivation.

Laisse une personne découvrir un ciel sans consignes. Observe son premier geste, son premier dépôt et sa compréhension du vol. Laisse-la décider librement de rejouer ou de partir avant toute question. Demande ensuite ce qui l’a surprise. Propose enfin le moment décisif puis un nouveau ciel. Sépare ces essais guidés des reprises spontanées. Le journal reste dans l’onglet. Un compteur ne révèle pas la motivation.
