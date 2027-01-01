# One more round Ω · Encore une partie

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=fr) · [Archived 8.8.8](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/echo-888/?lang=en)

Your most valuable loop becomes a move Echo can play against you. The score card draws the actual stroke. Choose **Rematch** to play the same sky immediately. The gold path is yours. Let it turn mint, then circle one of its marked stars. You take the other marked stars still in that orbit if no cross blocks the circuit. Rush a whole pink cluster twice in quick succession and Echo can move on before the old route is finished. Choose **New sky** for a fresh board or **Done** to stop. The city remains available after a win or a loss.

Ta meilleure boucle devient un coup que ton rival peut jouer contre toi. Choisis **Revanche** pour reprendre le même ciel sans refaire la leçon. Ton tracé revient en or. Quand il vire au vert, entoure une des étoiles visées. Tu prends aussi les autres cibles encore dans la boucle si aucune croix ne la bloque. Si tu vides deux cibles roses coup sur coup, Écho peut bifurquer. **Autre ciel** lance une nouvelle partie et **Terminer** te permet d’arrêter. La cité reste accessible, peu importe le résultat.

### Outrun your own shadow · Distance ton ombre

Score **more than twice** Echo’s points with at least **nine catches**. If you choose a rematch, a violet trail races you to the stars. Change direction. It flies the next move from your actual sequence one beat early, then does it again, then rests for a beat. Its points come only from stars it catches in time. The rival still thinks up its own routes. The shadow replaces the second rival. Winning again with at least nine catches teaches it the new route. It remembers up to four. When it says **I KNOW THIS MOVE**, reverse direction. The first 1.25 seconds of upcoming moves stay fixed. Losing keeps the challenge available. Pick a new sky to start clear. Your best pace compares this instant with the same instant in your personal best on this sky in this session.

Marque **plus du double** des points d’Écho en **neuf prises ou plus**. À la revanche, une ombre violette essaie d’arriver avant toi. Change de direction. Elle joue tes coups avec un temps d’avance, deux fois de suite, puis elle saute un temps. Elle ne marque que si elle attrape de vraies étoiles. Elle remplace le deuxième rival. Une nouvelle victoire en neuf prises ou plus lui apprend ton nouveau trajet. Elle peut en retenir quatre. Si elle annonce **JE CONNAIS CE COUP**, change de sens. Les 1,25 prochaines secondes du trajet restent fixes. Choisis **Autre ciel** pour repartir à zéro. L’écart indique où tu en es par rapport au même instant de ta meilleure partie sur ce ciel.

## What the game actually measures

No network analytics or durable identifiers. Ordinary play has no study record. Use one of the opt-in links with a consenting volunteer. Keep the invitation neutral and leave the player free to stop. No reward, reminder, countdown between rounds or automatic restart. Every study lives in just one tab until it is closed or reloaded. A result card presents explicit alternatives. **Done** offers a private answer and a local text receipt. Share only voluntarily. Do not promise anonymous aggregation or infer human behavior from software checks.

| Trial | English | Français |
| --- | --- | --- |
| One-tap rematch, same sky | [A](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=en&trial=plain) | [A](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=fr&trial=plain) |
| One-tap rematch, returning stroke | [B](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=en&trial=echo) | [B](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=fr&trial=echo) |

Assign each new participant to just one link at random before play, balancing input device and language. With consent count every arrival and each eligible result independently, including participants who close the page without sending anything. Say only “Try this game for as long or as little as you like.” / « Essaie ce jeu aussi longtemps que tu en as envie. » Avoid hints, coaching and requests to play again. Record failures to catch even one star separately. Never pool automation with people.

The main denominator is first completed duels with a successful catch, one per participant. The numerator requires an explicit first choice of rematch or new sky, two valid catches at least one game second apart in that next duel, and a report that the choice was the player’s own. Keep second-round completions, first-choice delay, same-sky and fresh choices separate. The immediate subset uses five seconds from an uninterrupted result screen. This operational threshold is a design choice. Keep the continuous latency and the interrupted count. An absent answer is unknown. Show bounds with and without unknowns rather than counting just returned forms. Report the share of all arrivals that reach an eligible finish. The comparison isolates the returning-stroke package on top of a one-tap result layout. It does not measure absolute preference against the older archive.

En mode d’essai, la première décision, le délai et deux prises réussies à au moins une seconde d’intervalle sont mesurés dans cet onglet. En choisissant **Terminer**, tu peux indiquer si la décision venait de toi. Rien n’est transmis. Fermer la page efface la fiche. Il n’y a aucune obligation de jouer une deuxième fois.

## Evidence

Run `node replay.cjs`, `node smoke.cjs` and `node build.cjs --check` from this directory. See `replay-study.json`. The sweeps use a first duel with rotating captures, then five synthetic rematch controls on each of 48 skies. Each variant is checked on the same development seeds. An extra 48 skies were reserved for the selected rule. The engine checks eligibility, no double-counting, score conservation against the lesson ledger, identical path geometry under translation and empty opening balances.

Before adding a shadow, with no reroute, the rush control won 48/48 and the roaming one 22/48. Always retargeting an emptied early cluster brought these to 38 and 14. Retargeting only repeated clearances within 4.1 seconds kept rush at 38 and raised roaming to 18. The replacement route is telegraphed for 1.65 seconds. The holdout gave 42 and 20 wins. Patient interception won all 48 on both sets. It remains a strong tactic in these simulations. The fixed camper and large-loop sweep won none. These results measure reachable strategies and mechanical balance. They give no estimate of voluntary human replay or enjoyment.

See `withShadow` for one route and `withRecall` for the final build. On those same sets, rushing won 38 and 42, roaming won 17 and 19. Waiting won 48 on each. These seeds had already been examined. The evaluation below used a separate group of 32 skies. These later became regression cases during the recall iteration.

## A critical playtest · Essai critique

All choices below were made by software. **No person was sampled and no replay rate is inferred.** The purpose was to find reasons a demanding player might put the game down. The critique below reflects design judgment.

- **A speedrunner can win without looking.** This was a real failure. Repeating 1 through 9 won every first rematch in the earlier build. The second rematch even reproduced both totals exactly on all 32 skies.
- **A player who learns the counter needs a fair way back.** Exact playback at matching times gave the computer the first claim on a tie. Reversing all moves still rewarded some mechanical sweeps. Intercepting every single move could drain nearly the entire board. The selected version anticipates two moves out of three. A violet outline and closing arc show the next danger. Move order matters even when pace stays fixed.
- **The original gesture must remain recognisable.** The gold outline uses the actual vertices of a past loop and may translate. The violet opponent visits the old positions. It has no artificial score, no future knowledge of new input and no third partner. Its first claim is never before 1.25 s. Very fast routes can still demand fast reactions. Violet target previews can overlap and need real phone testing.
- **An expert needs a reason to improve an easy win.** The live comparison against the best run is matched by elapsed time. A new sky or a reload clears it. The expert search and accurate interception controls still beat the rival consistently. The first duel and a fresh sky remain susceptible to fast sweeps. A new route can itself become repetitive. These are open difficulty questions.
- **An editor would cut an extra reward screen.** The original stroke, margin, and a hint about the next decision share the result screen. One tap restarts. A player can also end the session without losing any persistent reward. No attention or emotion metrics were collected.

### Matched comparison

| Simulated approach | First rematch before | First rematch now | Next rematch now |
| --- | ---: | ---: | ---: |
| 1 to 9 over and over | 32 | 0 | 0 |
| Faster key cycling | 32 | 0 | 0 |
| Fixed corners first | 32 | 0 | 0 |
| Same speed, reverse 9 to 1 after duel one | 32 | 32 | 0 |
| Cautious circuit | 19 | 17 | 10 |
| Late interception | 29 | 25 | 25 |
| Accurate interception | 32 | 32 | 32 |
| Imperfect circles aimed at the crown | 32 | 32 | 32 |
| Value search over nine positions | 32 | 32 | 32 |

Wins out of 32 per column. The full 11 controls, including skipping positions and a privileged route reader, total 2 × 32 × 11 × 3 = 2,112 scheduled duel runs. The control and revised builds share the first duel. Several probes intentionally share an initial sequence. The observations are paired. Controller intervals round up to 30 Hz simulation ticks. The nominal .44 s cycle is 14 ticks. These are engine inputs with synthetic gesture durations. The thumb profile uses the crown location and simulated aiming errors. The reader can inspect the next target in memory. Search compares the available legal captures across all nine positions. No hidden access is attributed to a person.

Run `node connoisseur.cjs` from this folder. The header explains how to reproduce the prior control. Compare both with `connoisseur.json`. For each round `w/d/l` count outcomes, `close` counts gaps at most 10% of combined score, `routs` counts at least double against a floor of one, `water` counts zero rival scores, `roll` counts the same score pair as last time, and `mirror` counts lead changes between second 18 and the finish. Other counters sum points, actions, missed attempts, time to first catch capped at 24 s, and mechanics used.

Sur 32 ciels distincts, répéter le parcours de 1 à 9 a fait passer les victoires en revanche de 32 à 0. Inverser le parcours sans accélérer a donné 32 victoires. Répéter ensuite ce même trajet inversé a donné 0 victoire. Les stratégies d’interception précise et de recherche de points restent très fortes. Ces parties simulées évaluent les règles. Seuls des volontaires peuvent nous dire si le plaisir de rejouer est au rendez-vous.

### Can I trick my own shadow? · Puis-je déjouer mon ombre?

A single route allowed a blind alternation between 1→9 and 9→1 to win 144 of 144 scheduled duels over nine rounds on 16 additional skies. Four-route recall reduced this to 32, all in rounds one and two. The AI sees the centres and timings of valid gestures, including those around empty space, never future inputs. Once at 2.75 s it compares at least two observed moves against up to four prior winning routes. It selects an older opening only if the mean discrepancy is below 85 board units and improves the current match by more than 45 units. One second of offset costs 125 units. A change leaves the upcoming 1.25 s untouched. No extra move or score for recognition. New sky and reload forget the routes.

A separate test used 32 new skies. The same sweep, reversal and return guaranteed that all 32 warnings appeared for each controller. Half a second after recognition the players could change strategy. All kept the same nominal 0.44 s input interval.

| Response to the warning in the third duel | Wins / 32 | Close finishes / 32 |
| --- | ---: | ---: |
| Ignore it | 0 | 0 |
| Reverse the order | 32 | 22 |
| Follow the visible crown | 32 | 0 |
| Visit corners first | 0 | 0 |
| Shift by three positions | 32 | 8 |

Even this stronger rival is fallible. Repeating the same feint can fail. Following the crown and rapid search remain very strong. The predictable loss for fixed orders could frustrate a player who misses the cue. Test that risk with people. A change in outcome measures tactical leverage, never desire to return.

To reproduce, run `node connoisseur.cjs --long --single` with the pinned single-route reference named in the source, then `node connoisseur.cjs --long` and `node connoisseur.cjs --warning`. Fields `longSingle`, `long` and `warning` record 2,304 and 480 additional scheduled runs respectively. The long test uses eight controllers. Two switch routes every duel or only after a loss. One attempts a two-position feint on recall. One switches to the corners after three rounds. The other four use the cautious, expert, accurate interception and imperfect crown controls. The `seen` counter records recognition, including a check against retroactive cue changes. No arm includes humans.

Sur 32 autres ciels, l’ombre a reconnu la même ouverture. Au troisième duel, poursuivre ce trajet sans réagir a donné 0 victoire. Changer de sens une demi-seconde après le signal en a donné 32, dont 22 duels serrés. Le rythme des commandes est resté identique. La question pour les volontaires est simple. Le signal se voit-il assez tôt pour donner envie de tenter la feinte?
