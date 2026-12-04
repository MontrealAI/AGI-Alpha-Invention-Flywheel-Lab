# Deadline-backed capacity offers

A fabrication shop can use a checked production calendar to answer whether a new order fits **without moving work it has already promised internally**. The productive asset is a portable record of the recipe, capacity and committed work, plus an executable way to verify an entire set of offers against it. An individually feasible offer does not reserve capacity for a second buyer. The proposed product is a pre-quote decision tool for a shop operator. A booking system would need live inventory, a fresh capacity snapshot, operator authority and an atomic reservation before it could bind the shop.

This assistant-led, local CPU experiment reused the Enclosure Studio recipe and Shop Capacity Planner from the integrated PR #646 source pinned in [protocol.json](protocol.json). The 18 committed units, two workstations, deadlines and material are authored inputs. No buyer, price, inventory balance or factory performance was observed.

## What the instrument produced

All runs independently verified the three committed orders. The unsuccessful arms exposed why aggregate idle time is insufficient for a reliable offer.

| Calendar construction | Idle assembly, day 1 | Committed work completes | Each four-unit rush offer on its own | Both offers staggered across days 1 and 2 |
| --- | ---: | ---: | --- | --- |
| Existing earliest-due-day plan | 15.9744 min | Day 2 | Refused | Refused |
| Move both operations to each order's due day | 72 min | Day 3 | Accepted | Refused |
| Retain the early cuts and reserve assembly | 72 min | Day 3 | Refused | Refused |
| Reserve a path through cutting and assembly | 72 min | Day 3 | Accepted | Accepted |

1. **Discover.** The existing planner used much of day 1 for later-due commitments. Moving all production to due days restored nominal slack but fragmented day 2. Retaining all original cuts separately moved the rush cut's earliest finish to minute 75.8592, leaving 44.1408 minutes of assembly against 48 needed.
2. **Invent and retain.** The final arm kept the verified recipe, the first committed cut and all reserved assembly slots. It used the existing planner to place a hypothetical four-unit reference batch before later cuts, then removed the reference work from the committed calendar while preserving the usable gap. Independent Python replay checked due dates, material, setup and operation quantities, capacity, non-overlap, precedence and exactly inherited segments.
3. **Compound and discover again.** The resulting bytes admitted either four-unit quote individually but rejected both on day 1. The complete conventional control exhausted **14,400** cutting/assembly order pairs for that joint refusal. The same asset admitted the combined four-plus-four order set when the second promise moved to day 2. Its extra modeled work was **31.9488 cutting minutes** including both setups and **96 assembly minutes**, with **28.2851712 m²** total planned material for all 26 units. The separately preregistered fresh three-plus-four staggered case also passed; a fresh six-unit same-day pair and the stock-exhaustion case failed. Reserve at the level of a feasible order set. Two alternative offers may consume the same underlying production window.

## Conventional alternatives and scope

Ordinary EDD and an independently implemented complete two-machine flow-shop replan both matched all **11** final decisions at the same stock, machine windows and due dates. They may move pre-existing work. The protected-calendar path provides auditable decisions when internal time slots must remain unchanged. The result does not establish a solver advantage, a lower complete cost or an outcome a capable incumbent cannot replicate. Non-entry keeps the committed schedule and adds no obligation. The reservation also delays the base calendar's makespan by one modeled day, which reduces the margin for disruption.

Every operation is serial within its resource. Setup immediately precedes the same batch's cutting. Operations may pause at day boundaries. The control enumerates independent cutting and assembly orders; earliest starts dominate for each such fixed order under these model assumptions. Inputs do not include release dates, storage costs, breakdowns, uncertain durations, labor calendars, multiple recipes, supplier lead time or order cancellation. The hashes identify exact bytes; they are not authorization to book work. Commercial demand, operating rights, complete costs, earned returns, autonomous model discovery and advantage over existing scheduling tools remain unverified.

## Reproduce

Run from this directory with Node and Python 3. The checked run used Node 24.22.3 and Python 3.12.14. No paid API, model dispatch, cloud compute or external action is called by these scripts.

```sh
replay_dir=$(mktemp -d)
node run.cjs > "$replay_dir/receipt.json"
python verify.py "$replay_dir/receipt.json" > "$replay_dir/verification.json"
node run.cjs "$replay_dir/receipt.json" > "$replay_dir/follow-up-receipt.json"
python verify.py "$replay_dir/follow-up-receipt.json" --prior "$replay_dir/receipt.json" > "$replay_dir/follow-up-verification.json"
node run.cjs "$replay_dir/follow-up-receipt.json" > "$replay_dir/coupled-receipt.json"
python verify.py "$replay_dir/coupled-receipt.json" --prior "$replay_dir/follow-up-receipt.json" --prior "$replay_dir/receipt.json" > "$replay_dir/coupled-verification.json"
for result in receipt verification follow-up-receipt follow-up-verification coupled-receipt coupled-verification; do
  cmp "$result.json" "$replay_dir/$result.json" || exit 1
done
```

[Initial contracts](protocol.json) · [Due-day reservation](release-protocol.json) · [First follow-up contract](follow-up-protocol.json) · [Coupled reservation contract](coupled-protocol.json) · [Final independent replay](coupled-verification.json)

## Français — Offres fondées sur une capacité vérifiée

Dans ce scénario illustratif, un atelier peut accepter l'une ou l'autre de deux offres urgentes de quatre unités sans déplacer ses trois lots déjà réservés. Il ne peut pas promettre les deux pour le premier jour. Il peut en revanche honorer les deux si la deuxième livraison est prévue le jour suivant. La vérification indépendante confirme les quantités, les fenêtres de travail, les échéances et l'absence de chevauchement.

Le premier calendrier a mobilisé trop tôt l'assemblage pour des commandes ultérieures. Réserver l'assemblage seul ne suffisait pas. Le dernier calendrier réserve un passage compatible à la découpe et à l'assemblage. Il conserve la recette, la découpe de la première commande et les plages d'assemblage déjà vérifiées. La replanification classique a obtenu les mêmes décisions sur les onze cas. Le scénario démontre une décision de soumission reproductible, sans mesure de rendement industriel, preuve d'avantage concurrentiel ni revenu observé.
