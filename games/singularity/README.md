# GAME Ω VII · The Singularity / La Singularité

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/singularity/index.html?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/singularity/index.html?lang=fr)

## Steal a line

Touch a star. Slide your finger to bend the gold path. White rings predict your catches, pink arcs mark Nyx’s. Release to fly. Seven flights, high score wins. A normal star is worth two, orange six. Near ties split the points.

Let the beams separate. Cross just ahead of Nyx in the middle and look for ⇄. **Trade paths for the rest of the flight.** You can start with a terrible route and steal the best part of a great one. Or collect one cyan diamond each. Both pilots gain range. With 48 catches and a relay you can finish a solar city even if you lose the race.

After a discovery the gold ring shows where the new pilot would aim on the next sky. Touch it to try the move. The number next to the pilot shows the best inherited solo yield and what that pilot found. The switched route can do better or worse in the duel.

## Vole une trajectoire

Touche une étoile. Glisse pour courber le tracé doré. Les cercles blancs annoncent tes prises, les arcs roses celles de Nyx. Relâche pour décoller. Le meilleur total après sept vols gagne. Une étoile vaut deux points, l’orange en vaut six. Les prises quasi simultanées sont partagées.

Laisse les rayons s’écarter. Croise Nyx avec une petite avance au milieu du ciel et cherche ⇄. **Vous échangez vos trajectoires jusqu’à la fin du vol.** Tu peux aussi viser un losange turquoise et laisser l’autre à Nyx. Chaque relais prolonge les deux vols. Avec 48 prises et un relais, vous pouvez achever la cité solaire, même si tu perds le duel.

Après une découverte, le cercle doré indique où le nouveau pilote viserait dans le ciel suivant. Touche-le pour essayer son coup. Les chiffres près du pilote comparent le meilleur rendement hérité en solo au sien. Le résultat en duel dépend aussi des échanges.

## Controls / Commandes

- Arrows / flèches — aim / viser. Shift / Maj — fine steps / précision.
- Z — cycle stars / parcourir les étoiles. X — try the last move from Nyx / essayer le dernier coup de Nyx.
- Space / espace — launch / décoller. H or P — pause. Esc / Échap — cancel / annuler.
- Hold Shift while pointing, or turn off the fingertip assist in Help for exact aims. The displayed line is the launched line.
- Maintiens Maj en visant ou désactive l’aide à la visée dans le menu pour viser précisément. Le vol suit le tracé affiché.
- Sound is optional. Reduced motion respects the device setting. The game needs Canvas 2D. No install, WebGL, network, persistence or audio device is necessary for local play.
- Le son est facultatif. Le jeu respecte le réglage de réduction des animations. Il exige Canvas 2D. Aucune installation, connexion, mémoire persistante ou sortie audio n’est nécessaire.

## Reproducibility

Open the self-contained `docs/research/infinite-evolution/singularity/index.html` online or offline. The two posters are optional. Run from this directory with Node 24. The game, build and numerical tests have no package dependencies.

```sh
node build.cjs --check
node feature.cjs
node test.cjs 64
node stress.cjs 128
node study.cjs 192 64 4200
node study.cjs 192 224 4200
```

Use `node build.cjs` to regenerate a working copy from the sources and bundled media. Published editions are pinned. Put future revisions on new routes. The prototype comparison in `lab.html` runs locally. For the optional offscreen input and canvas checks provide @napi-rs/canvas 0.1.100 and run `node lab.cjs` and `node play.cjs`. They write previews to the local work directory. These checks do not launch a browser.

### Race the trailer

The seven gestures in `evidence/feature.json` use the same aim assist and unaltered game as the release. Append its fragment to the published address. Play immediately against the same starting pilots or choose Help → Challenges & replays → Watch friend to watch the seven original inputs. The recipient's first different move can change the next generation. Merge combines at most four top policies from each final swarm, averages proposal weights and keeps the visitor's lesson. A recorded challenge can be inspected and modified. It is a toy replay, never a certified score.

### Vie privée / Privacy

La dernière course complète reste ici, si possible. Le lien de défi contient le ciel, les politiques de départ et les sept visées. Le jeu n’envoie aucun résultat. Le test facultatif conserve les gestes en mémoire jusqu’à la fermeture. Seul un export manuel les enregistre. Aucun point n’a de valeur financière.

Only the last complete race can be stored, under `omega.singularity.v1.completed`. A malformed or concurrently changed record is left alone. The game never reads an earlier game's keys. No account or game telemetry. Shared fragments encode the sky, starting policies and seven released aims. All points are fictional, nonredeemable and confer no rights.

## Voluntary playtest

Add `&trial=1` to a language URL for local, in-memory timings and choices. Use the ordinary URL otherwise. Invite each consenting newcomer to try the game on their own device and stop whenever they wish. Do not mention rematches, hints, scores to beat or a minimum session. Record interruptions separately. Count an unprompted second **launch** only after the first naturally finished match, distinguish the same sky and a new sky, exclude required QA runs, friend replay playback, observers, prior users and repeated recruits. Report those leaving before the first launch or finish separately. Missing logs and exits cannot be silently counted as wins or refusals. Use observer notes with consent, including early exits, to avoid sampling only people willing to export. No automatic upload or reminder.

After observing, ask what the player thought would happen, whether a move surprised them and how they could do it again in a changed sky. Test transfer separately with and without a visible ring. Save local data via Help or Lineage if the participant agrees. The JSON includes game inputs and elapsed times. There is no need to provide a name.

Pour un essai volontaire, ajoute `&trial=1` à l’adresse de jeu. Laisse la personne décider du moment d’arrêter, sans suggérer une deuxième partie. Compte un deuxième départ libre après une première partie terminée. Distingue la revanche du nouveau ciel, les abandons des interruptions et les essais imposés du jeu libre. Avec son accord, observe aussi les départs sans export. Demande ensuite quel geste l’a surprise et comment elle le reproduirait. Aucune donnée ne part automatiquement.
