# Infinite Evolution • What the score measures

Every dollar is fictional. A discovery earns nothing until an outside buyer accepts a proved delivery. The score counts that sale once, after costs. Game SOV cannot be bought, converted, transferred outside the game or used to make a claim.

Chaque dollar est fictif. Une découverte rapporte de l’argent uniquement lorsqu’un client accepte une livraison vérifiée. Le jeu ajoute au pointage le bénéfice de cette vente, une seule fois. Les SOV du jeu ne s’achètent pas et ne sont ni convertibles ni transférables à l’extérieur du jeu. Ils ne confèrent aucun droit réel.

## Reading the ledger

| Measure | Meaning |
| --- | --- |
| Revenue | Accepted lots × contract price in simulated US dollars. Unused buyer budgets expire. Sales by competitors earn the player zero. |
| Operating cost | Inputs, delivery, proof, continuity service and any partner royalties. |
| Score | Lifetime revenue less operating cost. This is also book wealth in this deliberately simple model. No debt, taxes, asset repricing, depreciation, resale, dividends or passive returns. |
| Liquid resources | Unspent proceeds at original contract prices. |
| Productive capital | Reinvested historical cost of equipment and know-how. Capital plus cash equals score. Neither purchasing nor reusing equipment adds another dollar of income. |
| Annual output | Gross delivery value in the last completed ASI year. Annual net deducts operating costs. Both start at zero. |
| Settlement | A separate ledger in millionths of game SOV. The amounts reflect varying contract terms. Never add the SOV balance to book wealth. |
| Reserve | A 2.5% hold on the gross settlement, rounded down, included in operating expense and dedicated to continuity. Unavailable to the player. |
| Volume | Gross payment, expense transfers including the hold, previous hold released to service providers, and productive purchases. This counts movement of already existing funds. |

The [scenario source register](https://github.com/MontrealAI/CRYPTOGENESIS/blob/1b2aa4ce0dc525e5ba682e8572c3769ed50ba0cd/research/millennium_fast/v1/Sources.md) gives two separate assumptions. The AGI share divides cumulative AGI net receipts by **US$15 quadrillion**. Each batch draws down this opportunity by total purchases from all suppliers. When an order requires all remaining buying power, the AGI window closes. Unspent capacity goes uncaptured. In ASI each new batch spans one modeled year. Share divides that year's net receipts by **US$128 quintillion**, one million times the study's rounded 2026 world GDP reference of US$128 trillion. Lifetime receipts continue to accumulate across completed deliveries. The two opportunity denominators stay separate. None of these quantities is a prediction.

La part de l’IAG correspond aux bénéfices cumulés de cette phase divisés par **15 billiards de dollars américains**. Pour la superintelligence artificielle, chaque nouvelle commande représente une année. On divise alors le bénéfice de l’année par **128 trillions de dollars américains**, soit un million de fois le PIB mondial de référence arrondi de 2026. On ne combine jamais les deux dénominateurs. Le capital investi et les liquidités sont les deux composantes du pointage. Le volume des règlements et la réserve de continuité en sont exclus.

## How the market works

Each lot represents one standardized unit of useful service. Four buyers recur with different inventions at six scales. Seeds fix conditional demand, technology shocks, rival bids, costs and upgrade menus. The player sees a cue before an order. The exact bid and allocation resolve at settlement.

1. A buyer requests 72–128% of the projected market, limited to whole lots and funded at a ceiling of $2,460 per lot. The next market projects 7–10 times all lots served. This unusually rapid adoption is an explicit FAST TAKEOFF assumption. It creates demand only. No score follows until production, proof and delivery.
2. A low-cost enterprise and a specialist quote alternatives. The cheaper alternative caps the basic bid. Research and proven capability can justify a quality premium under the buyer's $2,460 limit. Lost sales spur the price competitor. Licensed production strengthens the specialist. Both affect future prices and order shares.
3. Reliability, research, market access and rival strength determine a customer's allocation. The player's quota rounds up to a pilot lot. Actual sales cannot exceed that quota or available capacity. Competitors serve the remainder at the alternative price. This assumes they can always cover unmet orders.
4. An optional, exclusive pickup improves research, trust or cooperation. A partner can cover up to half of trained capacity, with a one-lot minimum offer and a separate availability bound. Only actual extra lots incur royalties. Hits remove up to four tiers of careful-delivery benefits. Shields preserve those benefits. The contracts are designed to preserve a positive base margin for playability.
5. The game must report a proof and the open contract identifier. Only a single settlement is accepted for that contract. A fresh investment requires a pending receipt and enough dollars and game SOV. The next contract unlocks after that choice.

Reinvesting deploys earlier liquid balances plus a share of the latest net receipt, rounded up. The percentages for curiosity, compute, solar drive, relays, shields and instruments are 71, 79, 72, 68, 65 and 77. Instruments lower installation costs. The slowest of experiments, energy and transport determines active capacity. At most 128 quadrillion production kits run concurrently. Excess installations form spare capacity without an independent sale value. The latest specialization can improve the next bid, throughput, cost or order share. Repeated upgrades have diminishing efficiency gains. The six worlds require 1, 150, 100,000, 100 million, 100 billion and 5 quadrillion units of installed throughput.

One billion game SOV exist across the player, the continuity reserve and the counterparty pool. The pool includes customers, suppliers and service providers. A contract quotes 1–50 game SOV independently of the dollar totals. Operating expenses use the same expense fraction as the contract's dollar ledger, rounded down to a millionth. Purchases return tokens to counterparties. The previous funded hold passes to the service provider on the next settlement. If the game stops, the last hold remains funded. No conversion market, new issuance, identity rewards or player-selected payer exists.

## Reproduce the accounting

From this directory with Node.js 22 or newer, run `node tests/economy.cjs`. No packages or network are required. The test independently reconstructs both ledgers from contract and upgrade records. It checks the budget including rival sales, proof requirements, stale and duplicate requests, invalid bonus combinations, depleted funds, supply, progression, localization and canonical save replay.

Seven policies used the same 128 seeds, 32 contracts per seed. The first five pursued the signaled pickup. The last two used balanced investment without pickups. All but the storm control sustained one hit every fifth contract, staggered by seed. Storm sustained twelve per contract. AGI results average final AGI share. ASI results average the final eight annual shares across all seeds.

| Investment policy | AGI share | ASI share | First stellar contract |
| --- | ---: | ---: | ---: |
| Follow the next event | 39.597% | 39.395% | 17–20 |
| Maximize installed capacity | 31.745% | 33.398% | 17–20 |
| Preserve the most cash | 26.489% | 38.250% | 18–20 |
| Improve the lowest available skill | 39.846% | 39.014% | 17–20 |
| Perfect foresight for one contract | 42.224% | 42.333% | 18–20 |
| No pickup | 32.693% | 31.532% | 18–20 |
| Storm | 12.704% | 22.363% | 18–20 |

The foresight benchmark plays all three choices on copies of the same state and selects the largest next profit. It had more information than a player. It led on AGI in 106 of 128 seeds and on the annual measure in 128. The evidence supports neither a universal optimum nor a Nash equilibrium.

A separate 512-contract run brought totals to **29,184 accepted deliveries and investments**, **116,758 rejected actions**, **14 rejected save mutations** and **2,691 successful save round trips**. A deliberately inconsistent zero-balance receipt originally let a negative purchase through. The corrected engine checks both balances against the receipt and rejects nonpositive purchases. The regression remains in the test.

These checks concern the local model. The game abstracts proof as a gameplay result. Replay detects inconsistent state, but a person who controls their browser can simulate actions or replace a personal score. No public leaderboard, identity assurance, independent chain, external payment, strategic collusion test among real people or real-world market calibration is implied. See [the research guide](Research.md) for the evidence behind the themes.
