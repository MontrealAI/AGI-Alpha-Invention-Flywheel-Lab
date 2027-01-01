# One more round Ω · Encore une partie

[Play](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=en) · [Jouer](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/?lang=fr) · [Archived 8.8.8](https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/echo-888/?lang=en)

Your most valuable loop becomes a move Echo can play against you. The score card draws the actual stroke. Choose **Rematch** to play the same sky immediately. The gold path is yours. Let it turn mint, then circle one of its marked stars. You take the other marked stars still in that orbit if no cross blocks the circuit. Rush a whole pink cluster twice in quick succession and Echo can move on before the old route is finished. Choose **New sky** for a fresh board or **Done** to stop. The city remains available after a win or a loss.

Ta meilleure boucle devient un coup que ton rival peut jouer contre toi. Choisis **Revanche** pour reprendre le même ciel sans refaire la leçon. Ton tracé revient en or. Quand il vire au vert, entoure une des étoiles visées. Tu prends aussi les autres cibles encore dans la boucle si aucune croix ne la bloque. Si tu vides deux cibles roses coup sur coup, Écho peut bifurquer. **Autre ciel** lance une nouvelle partie et **Terminer** te permet d’arrêter. La cité reste accessible, peu importe le résultat.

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

With no reroute, the rush control won 48/48 and the roaming one 22/48. Always retargeting an emptied early cluster brought these to 38 and 14. Retargeting only repeated clearances within 4.1 seconds kept rush at 38 and raised roaming to 18. The replacement route is telegraphed for 1.65 seconds. The holdout gave 42 and 20 wins. Patient interception won all 48 on both sets. It remains a strong tactic in these simulations. The fixed camper and large-loop sweep won none. These results measure reachable strategies and mechanical balance. They give no estimate of voluntary human replay or enjoyment.
