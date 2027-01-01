# Loop school · École de boucles

**Try this.** Cross your own trail around a seed. Deliver an invention and pick an upgrade. On the next flight, your turquoise double takes the same path. Watch the pink corners move as you fly. Press **Echo** or **E** to wrap a learned loop around the marked seed, then fly the other way. You can save that one command until after harvest to intercept a rival instead. After five deliveries, teach the team at least two loops and it can try both jobs at once.

**À toi de jouer.** Fais le tour d’une graine et recoupe ta traînée. Livre une invention et choisis une amélioration. Au vol suivant, ton double turquoise reprend ton trajet. Observe le cadre rose pendant que tu voles. Appuie sur **Écho** ou sur **E** pour encercler la graine ciblée et file dans l’autre direction. Tu peux aussi garder ta commande pour intercepter un rival après la récolte. Après cinq livraisons, si ton équipe connaît au moins deux boucles, elle peut tenter les deux manœuvres en même temps.

**Pause → Evolution atlas** shows the paths in memory. Pick the widest, quickest or automatically adapted loop. Turn echoes off to fly alone. A hit means the command caught at least one live star, unpicked seed or active opponent before the delivery. A miss is possible. A rival can dodge. Another pilot may get there first.

**Pause → Atlas de l’évolution** affiche les trajets en mémoire. Choisis la boucle la plus vaste, la plus rapide ou celle que l’équipe adapte à la situation. Désactive les échos si tu préfères piloter en solo. Pour réussir, une boucle commandée doit capter au moins une étoile, une graine ou un adversaire encore en jeu. Le rival peut esquiver la boucle. Un autre pilote peut aussi te devancer.

## ∞ Full RSI · Autoamélioration complète

**Watch the green trail.** A pupil learns the outline you flew. It finds a cluster of loose stars to sweep while you choose your gardens. Outrun it and you can take those stars first. Each star has one owner. It takes a real catch and a reinvestment to try a new design. Watch the fourth delivery closely. If two pupils have improved on their teachers and the second makes a catch, the receipt lights up with **∞ Full RSI**. See your lineage and its trials in the atlas. You can turn off echoes there.

**Suis la traînée verte.** Un élève apprend la forme de ta boucle. Pendant que tu choisis tes jardins, il repère un groupe d’étoiles et tente de les ramasser. Si tu le devances, elles sont à toi. Une étoile ne compte qu’une fois. Il faut une prise en vol et un réinvestissement pour essayer une nouvelle forme. Surveille ta quatrième livraison. Si deux élèves ont surpassé leur maître et que le deuxième réussit une prise, ton reçu affiche **∞ Autoamélioration complète**. Dans l’atlas, tu peux consulter la lignée et ses essais ou désactiver les échos.

This achievement describes a **bounded game mechanic**. The browser runs a small search over polygons. No weights or programs leave the device. No financial score comes from training, earning a badge or gathering stars.

Ce succès concerne uniquement le jeu. Le navigateur compare des polygones à l’aide d’un petit algorithme local. Les données d’apprentissage restent sur ton appareil. Les essais, les étoiles et les distinctions ne rapportent aucun dollar fictif.

### What changes between generations

1. Sample a funded, player-flown loop on 16 rays around an interior point. A new pupil starts with the proportions of this loop and a limited reach. The original flight path and the steerable echo remain separate.
2. Deploy the pupil once in the next flight. Lock onto a visible cluster, trace the pupil’s polygon, then remove only stars that are still present and inside when it closes. The pupil can miss. It has no access to settlement, upgrades, seeds or crowns.
3. Feed the measured catch back into the next search. The catch changes the size and direction of proposed steps. The inherited teacher allocates six to sixteen probes among four ways to change the boundary. The value of past proposals changes its allocation. Research, instruments and computation increase the probe budget. A new gesture can contribute features to a splice.
4. Select one student on eight 32-star training courses. Freeze that choice. Use the same 12 separate 32-star exam courses for it and its parent. Require a training improvement, at least four extra exam stars, wins on four or more exam courses, and more wins than losses. A failure retains the parent’s shape and proposal policy. The next exam uses another generation’s course seed.
5. A successful student inherits a new proposal policy along with its geometry. It must fly before it can become a teacher. The milestone requires two adoptions and an actual catch by the descendant. The atlas retains the most recent eight tests. A finite reach and a perimeter budget allow plateaus.

The [matched checks](evidence/recursion.json) separate geometric pickup potential from actual in-flight yield. They compare three generations on identical anchor points, perturb the learned proposal policy and live feedback separately, and check rejection, reload and malformed data. The two browser runs below use only ordinary input to change play. They check the visible receipt, recover an interrupted sale, recover the fifth archive, and independently reconcile amounts through the next generation. They cannot demonstrate human comprehension or general intelligence.

[English flight](evidence/lineage-en.json) · [Vol en français](evidence/lineage-fr.json) · [Algorithm](src/recursion.js) · [Live pickup](src/pupil.js)

```sh
node tests/recursion.cjs
node tests/lineage.cjs index.html
GAME_LANG=fr node tests/lineage.cjs index.html
```

## Local rules

- The last crossed path is replayed literally in normalized arena coordinates. The school separately chooses one example from a completed flight. Its training weight is one per enclosed star, six per seed and four per parry. The latest wins ties. These weights never affect the dollar score.
- Reinvestment promotes the example. Keep the newest shape and up to three productive older ones. A resampled loop uses up to 64 points around an interior anchor. Width is measured by enclosed area and speed by perimeter. Both refer to the observed shape before scaling.
- Echo repositions the template at the lit seed. After harvest, the team favours a rival winding up for a charge. If all ordinary rivals are gone it can sweep remaining stars. Each pilot uses a different example. One command is available per flight. It cannot break a crown, verify an invention, submit a sale or buy an upgrade.
- The planner compares two, four or eight rotations per shape as research or era advances. It uses visible locations and the past hit rate for each angle, smoothed with one prior success and failure. It also accounts for flight duration, visible stars, rivals and the indicated buyer preference. Instruments expand the sweep up to an area cap. Compute cuts the time to close the loop. Templates are evaluated against current objects again at closure. Every hit and miss updates that orientation’s history.
- Turning off echoes cancels current helpers from the school. No command is refunded. Local saves carry in-flight paths, remaining actions, learned examples and counts. A missing or malformed school resets that optional component independently of a valid receipt ledger. Every sky starts with its own history.
- Mimics and Prism use a 5 × 3 map of crossings from previous flights. A tile updates only when Luma enters it. Earlier influence halves at the start of each new flight. Rivals can bias a charge toward a nearby, previously visited tile. They see positions and velocities. They have no access to pending input, the intended destination or future steps.
- Flare lunges in a straight line. Halo sweeps a 12-segment curve. Prism favours familiar crossings. The lane locks before the charge. Parrying cancels it. Only one rival can wind up or charge at once. After reappearance, a mint ring marks a brief grace period against contact.

## Reproduction

Run from the game directory with Node.js.

```sh
node tests/memory.cjs > memory-run.json
node tests/weave.cjs > weave-run.json
```

The [school experiment](evidence/memory.json) steers two distinct initial circuits on each of six skies, then continues through twelve deliveries. For each flight from three through twelve, compare the same saved position under three actions.

1. Send the adapted loop.
2. Stay in place for the same 86 simulation ticks, with the same automatic replay.
3. Send the command with the same learned shapes, forgetting only their prior angle-specific hit and attempt counts.

The test checks that the paired positions coincide, and no branch earns dollars before delivery. It counts changes in seeds, live stars or parries. Separate trials test mid-flight reloads, invalid school records, two-pilot casts, rival memory, locked endpoints, cancellation and charge speed. The history comparison measures whether past outcomes change present play. It does not establish that all learning improved every decision. Time is simulated and the display is stubbed. See the separate browser tests for real input and rendering evidence.
