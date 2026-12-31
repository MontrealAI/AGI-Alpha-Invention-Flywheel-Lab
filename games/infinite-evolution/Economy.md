# Infinite Evolution • What the score measures

Every dollar is fictional. A discovery earns nothing until an outside buyer accepts a proved delivery. The score counts that sale once, after costs. Game SOV cannot be bought, converted, transferred outside the game or used to make a claim.

Chaque dollar est fictif. Une découverte rapporte de l’argent uniquement lorsqu’un client accepte une livraison vérifiée. Le jeu ajoute au pointage le bénéfice de cette vente, une seule fois. Les SOV du jeu ne s’achètent pas et ne sont ni convertibles ni transférables à l’extérieur du jeu. Ils ne confèrent aucun droit réel.

## Stellar Ascension · How to read an upgrade

**Choose tomorrow’s route today.** If the Compute card says *Power · trials +30%*, fly through at least one Power seed on the next order. A route with no Power still keeps your equipment, but that trial expires unused. The capacity beside the offer is an installation forecast. Buyers can order less, and a trial or a paid partner can help fill more.

A rival can copy your **last delivered mix**. Repeating the same three types in a different order still counts. If the season changes and that mix becomes impossible, there is nothing to copy. Look for *Vary your mix*. Changing one resource type avoids the response. Taking Research instead of another crystal softens the impact of a repeat. Sometimes repeating is worthwhile to service the collector.

**Prépare ton prochain vol.** Si la carte Calcul indique « Énergie · essais +30 % », récolte au moins une graine d’énergie au prochain vol. Sinon, tu conserves ton équipement, mais tu perds cet avantage ponctuel. La capacité indiquée sur la carte est une prévision. Le client peut commander moins de lots. Des essais supplémentaires ou l’aide d’un partenaire peuvent te permettre d’en livrer plus.

Ton rival connaît la recette de ta dernière livraison. Quand tu vois « Varie tes choix », remplace une graine par une d’un autre type. Changer l’ordre de récolte ne suffit pas. Si tu reprends ta recette pour assurer l’entretien du collecteur, le cristal Recherche peut limiter la baisse de prix. Ton rival ne voit ni tes commandes de jeu ni ton trajet en cours.

### Terms of a trial

| Upgrade | Seed required | Ordinary trial | Matching market event |
| --- | --- | ---: | ---: |
| Curiosity | Ideas | +$62 to bid quality | +$155 |
| Compute | Power | +10 points of trial capacity | +30 |
| Solar drive | Power | −$66 cost per lot | −$106 |
| Relay fleet | Links | +21 to buyer reach | +56 |
| Proof shield | Links | +18 to buyer trust | +52 |
| Instruments | Ideas | −$48 cost per lot | −$94 |

These are inputs to the order calculation. They cannot override the price cap, cost floor, training ceiling, available partners, buyer budget or demand. Acquisition and maintenance still cost money. Reach and trust affect a share of the available lots, never a cash balance. A matching Solar drive also avoids a power shortage surcharge. Installations retain their longer-term effects after the trial.

A repeat reduces the cheapest competing offer by 64 fictional dollars per lot and adds 12 to rival weight in the order allocation. With Research, those figures fall to 18 and 3. The previous receipt is the only source for this response. An opponent never gets paid for copying. Customers still purchase actual lots at the quoted prices. The ledger records the trial used and the rival discount on each eligible receipt. A repeated order cannot mint a second receipt.

A new arcade campaign records its first Stellar order in the saved ledger. A returning NOVA player keeps previously earned balances and the pending menu exactly. The first *unpaid* flight on the new rules adopts the trial terms. The arcade checks attainable resource counts against each season’s two–two–one distribution. Flight one has no optional crystal. The old model remains available to reconstruct earlier receipts and run historical comparisons. Sums are integers. Compact cash and capacity labels round decimal digits directly. The detailed Frontier percentages use integer division with up to 26 fractional digits, with an ellipsis for a repeating decimal.

### Balancing and held-out evaluation

Run `node tests/markets.cjs` from the game directory. [Complete results](evidence/markets.json) include the calibration grid, held-out skies, a matched reference and four sensitivity trials. The seed stride is 65,537. Selection used 16 skies starting at 0x1af50000. The comparison used 64 different skies starting at 0xe1ca0000. Every policy faced the same initial gardens, market sequence and imposed hits per sky. Costs, capacity and rival strength could diverge through sales. Each policy ran 32 deliveries. Flight time and the skill needed to execute a route are outside this experiment.

On the calibration skies the fixed one-of-each approach led on early earnings in eight of 16 skies without any copying. At a rival discount of $180 with 36 extra rival weight it led in one, and at $320 with 72 it never led. The shipped $64 and 12 setting kept three early wins for that approach and encouraged adapting to a previous delivery. All four settings and the Research mitigations are reproducible with `--calibrate`. This is a design choice from a small comparison.

| Strategy on 64 held-out skies | Net after 8 flights, game US$ billions | Cumulative AGI share | Mean annual ASI share, flights 25–32 | Flights at full power |
| --- | ---: | ---: | ---: | ---: |
| Steady · one of each, weakest skill | 12.704 | 47.954% | 46.922% | 10.516 |
| Cash · one of each, cheapest offer | 7.114 | 39.912% | 45.075% | 10.141 |
| Industry · Power, cooperation, capacity | 8.596 | 30.939% | 33.337% | 7.969 |
| Defence · Links, security, shields | 2.100 | 16.303% | 37.803% | 8.125 |
| Research · Ideas and research first | 11.550 | 40.441% | 38.372% | 0 |
| Signal · prioritize market and event | 12.635 | 48.724% | 48.208% | 6.922 |
| Cycle · alternate a balanced and idea-heavy mix | 12.879 | 49.531% | 49.410% | 8.953 |
| Service · vary the mix, maintain coverage | 13.284 | 50.248% | 49.495% | 10.641 |
| Adapt · match the trial, demand and upkeep | 12.842 | 49.294% | 49.001% | 10.516 |
| Privileged foresight · maximize the next sale | 14.050 | 53.044% | 52.546% | 7.141 |

All values are means. Seven of the nine ordinary policies won or shared an early earnings lead at least once. Cycle led in 31 skies on the annual measure and Service in 27. Foresight could inspect all 20 current offers after flight one and all three upgrades against every next-flight mix and pickup, including no pickup. It had advance knowledge of impacts. It earned more on average but operated at full power for 3.50 fewer flights than Service. Research without a maintenance plan never held the complete collector. No claim of dominance, equilibrium or optimal play follows from these samples.

The first 16 held-out skies were also tested with one assumption altered at a time. Service averaged $14.316 billion over eight flights under standard demand growth of 7–10 times. That fell to $2.367 billion at 5–8 times and rose to $34.705 billion at 9–12 times. Raising base operating cost by $120 per lot dropped its AGI share from 49.807% to 45.807%. Reducing both rival offers by $100 per lot gave 47.089%. The scale depends strongly on the assumed demand path. The game makes no real-world growth forecast.

### Migration and adverse actions

Run `node tests/market-replay.cjs`. [Ledger checks](evidence/market-replay.json) reproduce 18 SHA-256 fixtures across six NOVA pending orders, menus and purchases from [the preserved release](https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/tree/50782a0264c2fa19ce506d1cd57f92a4f86d1816/games/infinite-evolution). Thirty pending histories each continued through three new purchases. An independent reconciliation of 2,176 new sales and purchases included a 1,024-flight run, 407 successful save round trips and 1,156 rejected mutations. There were 36,860 rejected commands including 10,715 impossible recipes. All six trials were both activated and missed. Sales fell below installed capacity in 1,847 cases and rose above it in 240 through training or cooperation. Any player who controls the local code can construct another history. These checks do not authenticate public scores.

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

## Intelligence Field Ω • Choose three of five

The first flight teaches delivery. On later flights five regions offer two units of one resource, two of another and one of the third. Their positions and the scarce resource rotate with the seed and season. Each completed region can contribute once. Three completed regions define an order's mix. Growing a field, crossing it or dispatching help earns no money.

| Resource | Effect on this delivery | Skills that improve it | Favorable conditions |
| --- | --- | --- | --- |
| Ideas | Improve the offer's quality and price up to the buyer's ceiling | Curiosity and instruments | Design race or compute rush |
| Power | Increase physical throughput and lower input costs | Compute and solar drive | Power squeeze or rare materials |
| Links | Reach more buyers, reduce delivery costs and expand available partner service | Relays and shields | Remote orders or trust crisis |

The first bloom in a resource contributes six units of effective input. The next contributes four. A third, reachable only in an engine stress case, contributes two. Combining ideas and power improves throughput. Combining ideas and links attracts more orders. Combining power and links opens additional partner capacity if cooperation was selected. In-house production stays within 130% of installed capacity, including specialized compute. Operating cost stays at least $92 per lot before partner fees. A brighter idea can raise the price while leaving the firm unable to fill an order. Energy can sit unused when too few buyers are within reach.

À partir du deuxième vol, fais éclore trois régions sur cinq. Les idées bonifient ton offre. L’énergie te permet de produire davantage à moindre coût. Le réseau facilite la livraison et élargit ta clientèle. La première région d’un type apporte plus que la deuxième. Un bon choix dépend du marché et des capacités que tu as déjà développées. Seule une livraison vérifiée et acceptée rapporte un bénéfice.

The historical engine accepts an optional three-integer vector in the order ideas, power, links. Counts must lie between zero and three and sum to three. The board determines which counts are reachable. The engine stores an independent copy in the receipt and a fourth entry in the action log. A missing fourth entry preserves the original calculation for older saves. Replaying an action does not credit a second payment.

## NOVA reference · Reproduce the field comparison

The allocation, collector and original accounting comparisons below use the pre-Ascension rules to protect existing histories. The arcade now applies trials, seasonal supply checks and adaptive pricing as described above.

Run `node tests/allocation.cjs`. Across 128 seeds, flights 2–24 supplied 2,944 matched markets. The test reads the game's actual region generator, checks all ten ways to pick three regions per market and compares the five distinct feasible mixes. It holds skills, budget, buyer, rivals, pickup and storm damage fixed within a market. Each next market starts from the balanced choice with a rotating upgrade. Every fourth seed skips pickups and the others use the indicated pickup. Two hits occur every fifth order, staggered by seed.

| Ideas · power · links | Times available | Unique profit leads | Mean profit as % of the best available mix |
| --- | ---: | ---: | ---: |
| 1 · 1 · 1 | 2,944 | 900 | 97.634% |
| 2 · 0 · 1 | 1,964 | 752 | 96.297% |
| 1 · 0 · 2 | 1,963 | 731 | 95.605% |
| 1 · 2 · 0 | 1,961 | 252 | 92.461% |
| 2 · 1 · 0 | 1,964 | 226 | 93.898% |
| 0 · 2 · 1 | 1,961 | 34 | 93.225% |
| 0 · 1 · 2 | 1,963 | 9 | 93.770% |

Each mix led at least once. Balanced play was competitive and lost in 2,044 cases. These figures measure immediate profit on a common trajectory. They do not rank long-run strategies. The tests examined 29,440 region selections and 14,720 feasible recipe comparisons. The 14,720 feasible comparisons belong to a larger set of 29,440 engine quotes covering all ten mathematical vectors per market, even those excluded by the board. In 993 of these markets an all-ideas stress case raised price but earned less than all-power. All 2,944 markets showed diminishing marginal price gains. The checks also rejected 2,971 invalid or duplicate commands and eight damaged saves, with 386 successful save round trips.

## The stellar collector • Le collecteur stellaire

Starting in the orbital city, an investment after a verified field delivery can bring sectors of a stellar collector online. Its twelve sectors are fictional infrastructure milestones. Type II means all twelve are operating together. The simulation does not measure stellar energy in watts. The collector is a capability of the equipment already purchased. It creates no additional asset valuation, operating income, payment or tokens.

| Investment in a single turn | Service in the mix or upgrade | Sectors brought online |
| --- | --- | ---: |
| Below US$1 quadrillion | Any | 0 |
| US$1 quadrillion or more | Any | 1 |
| US$50 quintillion or more | Power | 2 |
| US$65 quintillion or more | Both power and links | 3 |

Apply the highest qualifying line once. A power region or the solar drive supplies power. A links region or the relay fleet supplies links. Sector 12 requires a delivery in the stellar gardens during ASI. From eight operating sectors onward, the collector needs service at every investment, starting with power and alternating with links after each successful service. A missed obligation takes one sector offline in place of expansion. The same service remains due. The first turn at full power starts a streak of one. Any interruption resets it. A later qualifying investment can restore full service.

Each investment option previews its outcome. Nothing changes until the player makes the purchase. Older histories without field data retain their original balances and no collector. Once a collector exists the game requires the service mix for every new order. Neither waiting nor closing the browser consumes or supplies service.

À partir de la cité orbitale, tes investissements peuvent mettre en service les douze secteurs d’un collecteur stellaire. Dès que huit secteurs fonctionnent, il faut fournir à tour de rôle de l’énergie et du réseau, en commençant par l’énergie. Une région du bon type ou l’amélioration correspondante suffit. Si le service manque, un secteur s’arrête et la série prend fin. Rétablis le service pour le remettre en marche. Le douzième secteur exige une livraison dans les jardins stellaires en phase de superintelligence. Le type II est un objectif fictif du jeu.

Run `node tests/stellar.cjs` to reproduce the following first full-power turns. All three policies used seeds 1–128. Balanced rotated upgrades with one region of each type. Dispatch chose the forecast upgrade and the requested service under three hits per order without pickups. Specialize used power and links with the largest projected installed capacity. Balanced and specialize used the indicated pickup after the first flight.

| Policy | Earliest | Latest | Mean |
| --- | ---: | ---: | ---: |
| Balanced | 21 | 24 | 22.313 |
| Dispatch | 23 | 26 | 24.422 |
| Specialize | 22 | 26 | 23.641 |

The test checked 33,936 forecasts and 11,312 investments. Each of 384 runs interrupted service twice and recovered both times, for 768 losses and repairs. Separate boundary cases kept sector 12 offline when either required condition was absent. Checks rejected 6,327 attempts to omit service and 1,920 corrupted saves. All 1,921 valid save round trips passed. These are engine results under specified inputs. They do not establish how quickly a person will finish a run.

## Reproduce the original accounting baseline

From this directory with Node.js 22 or newer, run `node tests/economy.cjs`. No packages or network are required. The test independently reconstructs both ledgers from contract and upgrade records. It checks the budget including rival sales, proof requirements, stale and duplicate requests, invalid bonus combinations, depleted funds, supply, progression, localization and canonical save replay.

This separate regression omits field inputs to preserve the original strategy comparison. Two saved-state digests check exact compatibility at contract 24 before and after investment. Seven policies used the same 128 seeds, 32 contracts per seed. The first five pursued the signaled pickup. The last two used balanced investment without pickups. All but the storm control sustained one hit every fifth contract, staggered by seed. Storm sustained twelve per contract. AGI results average final AGI share. ASI results average the final eight annual shares across all seeds.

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

## Where the player flies

Every garden retains a harvest count and unfinished growth. Time advances while the flight runs. Unattended seeds can reach 59% through natural growth. An adjacent bloom can give them a further push, up to 94%. Finishing always requires a field. There is no income from idling. A harvested garden matures on later visits. After a flight, up to 56% charge carries over for an unharvested seed.

Luma divides attention among seeds in range. A second field unlocks on flight three. A third arrives on flight eleven or as early as seven with two compute upgrades. Directing an extra field commits it for that flight. Relays extend the pulse from one neighbour to two. A helper can tend one plot with permission. It cannot invest or transfer funds. A player can recall it in the pause menu.

Three blooms enclose a triangle. A point inside it is safe even when the player's short shield expires. Spreading the triangle across the board can shorten an exposed return trip, but it can also expose Luma to storms on the way out. Twelve maintained sectors cover the whole board. “Type II” here means the complete collector ring in the fictional scenario. No physical wattage, engineering feasibility or economic forecast is inferred.

### Arcade • What a loop is worth

A loop sweeps stars, clears rivals and grows enclosed seeds. The next flight can replay its geometry. The replay has to encounter something useful on the new board to matter. Nobody gets paid for collecting a star, completing a loop, reproducing it, clearing an enemy or reaching a milestone. Those actions affect access to a lab, exposure to hazards and the mix of resources available for the next delivery.

The [arcade trials](evidence/weave.json) compare three assisted routes on the same six seeds at each of two sizes. Each trial uses eight deliveries, identical investment rules and the demand cue. Time is simulated flight time. Impacts are totals across 12 runs.

| Approach | Mean seconds | Mean net game US$ billions | Impacts |
| --- | ---: | ---: | ---: |
| Fly directly | 27.588 | 10.645 | 53 |
| Dispatch remote fields | 26.397 | 10.641 | 53 |
| Start with a loop | 34.374 | 10.660 | 46 |

Parallel attention saved time. Drawing a loop first gathered more stars and slightly improved mean net receipts at the cost of time. These are small samples of scripted strategies. The earnings spread is narrow and does not establish an optimum. Run `node tests/weave.cjs` to repeat the comparison and the additional long campaigns.

### Garden ruleset • Matched flight comparison

Run `node tests/spatial.cjs`. The real movement controller, growth, contacts and transaction functions ran on simulated time in a stub browser interface. Each policy flew eight deliveries on the same 12 seeds and two screen sizes. All requested the indicated crystal and bought the forecast upgrade. No helper or dash was used. Figures below are per eight-flight run except total impacts and first-place counts.

| Route | Mean seconds | Mean net US$ billions | Impacts in 24 runs | Highest net in 24 |
| --- | ---: | ---: | ---: | ---: |
| Nearest | 31.65 | 10.340 | 64 | 4 |
| Market signal | 32.87 | 10.495 | 64 | 13 |
| Widest triangle | 34.44 | 9.748 | 108 | 4 |
| Send a parallel field to the far side | 29.17 | 9.935 | 50 | 3 |

Parallel fields were fastest in 23 of 24 comparisons. The widest triangles gave more time under shelter than the nearest route, yet the extra distance led to more impacts. Each strategy led on net earnings at least three times. Timings exclude menus and reflect scripted movement, not human reaction times. See the exact per-seed [results](evidence/spatial.json).
