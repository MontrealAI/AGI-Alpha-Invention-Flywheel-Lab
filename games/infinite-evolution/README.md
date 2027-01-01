# Infinite Evolution Arcade · The Living Game

[Play in English](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=en) · [Jouer en français](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=fr) · [Standalone HTML](../../docs/research/infinite-evolution/index.html) · [Game notice / Avis](NOTICE.md)

![Luma and the living loops](assets/poster.webp)

**One loop becomes two pilots.** Catch the star. Follow the pink arc, turn back and cross your gold trail. Tap the bright button for a guided turn. Drag it sideways to bend the shape. Bring three seeds to life, fly to the lab, prove the invention at the crystal, then deliver it at Ω. Your first reinvestment sets your pupil free.

**Une boucle, deux pilotes.** Attrape l’étoile. Suis l’arc rose et reviens croiser ta traînée dorée. Pour un virage guidé, touche le bouton lumineux. Fais-le glisser de côté pour modifier la courbe. Fais éclore trois graines, passe au labo et mets ton invention à l’épreuve au cristal. Livre-la au portail Ω. Dès que tu réinvestis, ton élève prend son envol.

## Catch the moving sun · Attrape le petit soleil

Once your pupil takes off, fly somewhere else. Watch the mint trail. A pupil can harvest stars, bloom seeds and intercept rivals. Let your loops meet before the light fades to open a bridge and pierce a guardian’s crown. Aim a tight turn at the little sun. It flies the shape that you taught. You can also trap a rival or link with a pupil to open the lab. The red collector is carrying real stars from this board. Encircle it to free them.

Laisse ton élève explorer une partie du ciel et prends une autre direction. Surveille sa traînée turquoise. Il peut cueillir des étoiles, faire éclore des graines et intercepter des rivaux. Si vos boucles se croisent à temps, un pont stellaire s’ouvre et perce la couronne du gardien. Le petit soleil suit la courbe que tu as enseignée. Encercle-le ou piège un rival pour déverrouiller le labo. Si tu attrapes le voleur rouge dans ta boucle, il relâche son butin.

| Action | English | Français |
| --- | --- | --- |
| Fly · Vol | Arrows, WASD, drag or tap | Flèches, WASD, glisse ou touche la cible |
| Assist · Aide | Enter or a bright target | Entrée ou cible lumineuse |
| Loop · Boucle | Draw, or hold Q or ↻ to size and release | Trace une boucle ou maintiens Q ou ↻ pour en régler la taille, puis relâche |
| Dash · Élan | Space or Dash | Espace ou Élan |
| Invest · Réinvestir | Pick a card or press 1, 2 or 3 | Choisis une carte ou appuie sur 1, 2 ou 3 |
| Ancestry · Lignée | Pause → My living tree | Pause → Ma lignée |

Your tree records actual pilot strokes and accepted descendants. Replay a shape, choose a pilot to lead, save your card as a PNG or copy the sky link. Friends get the same challenge seed. Your balance, inventory and private flight history stay on your device. Sharing a course does not certify a score.

Ta lignée conserve les gestes des pilotes et les variantes retenues. Revois une boucle, choisis qui mènera le prochain vol, enregistre ta carte en PNG ou partage le même ciel. Ton solde et ton journal restent sur ton appareil. Le partage d’un parcours ne certifie aucun pointage.

## Follow a discovery · Suivre une invention

- [Living loops and trial results](Field-notes.md) · [Bounded learning and held-out exams](Generations.md)
- [Market trials / Essais de marché](Market-results.md) · [Accounting](Economy.md) · [Research sources](Research.md)
- [Save transfers / Sauvegardes](Compatibility.md) · [Original audio, art and licences](NOTICE.md) · [Launch posts / Publications](Launch.md)
- [English film](media/Living-Game-EN.mp4) · [Vidéo en français](media/Living-Game-FR.mp4) · [Illustration en français](assets/poster-fr.webp)

## Offline · Hors ligne

Run the first line with Node.js 22 or later, then open the HTML. All runtime assets are included. Playwright is needed only for the browser tests. With the Playwright Chromium binary installed, omit CHROMIUM. Set it to the executable path to use another Chromium installation.

Lance la première commande avec Node.js 22 ou une version ultérieure, puis ouvre le fichier HTML. Les illustrations, les sons et les bibliothèques sont intégrés. Seuls les essais dans un navigateur exigent Playwright.

```sh
node build.cjs index.html
node tests/arc-return.cjs index.html
node tests/living-play.cjs index.html duet en 6
node tests/living-play.cjs index.html duet fr 6
node tests/living-transfer.cjs index.html
node tests/lineage.cjs index.html
node tests/living-field.cjs
node tests/genome.cjs
node tests/markets.cjs
node tests/weave.cjs
```

## Earlier editions · Éditions précédentes

[Stellar Ascension](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/stellar/) · [NOVA](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/nova/) · [Stellar guide](Stellar.md) · [Stellar tests](Qualification.md)

The first launch of the new campaign looks for an existing Stellar campaign, then for NOVA. It reads a local copy into a separate slot and leaves the old games alone. Only a save on the same browser origin is visible. Export from the pause screen before changing devices. A new Living lineage starts from a useful loop.

Au premier lancement de la campagne, le jeu cherche ta partie de Stellar, puis celle de NOVA. Il en fait une copie dans un nouvel emplacement, sans modifier la partie d’origine. Seules les parties enregistrées dans le même navigateur, à la même adresse d’origine, sont accessibles. Pour changer d’appareil, exporte ta partie dans le menu de pause.

All balances and SOV units are fictional. No real transaction, conversion, investment, prize or financial right exists. Tous les soldes et les SOV sont fictifs. Aucune transaction réelle, conversion, possibilité d’investissement, récompense monétaire ni créance.
