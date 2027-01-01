# What the pupil learns

The pupil evolves a small flight program on the device. It can inherit both its route and the probabilities it uses to propose edits. In a synthetic tournament this improved on replay. The tournament did **not** establish an advantage for inheriting the probabilities. A strong direct optimizer won most comparisons.

## From a gesture to one flight

A teaching card supplies a centered outline, closure time, purpose, and the actual counts of stars, blocks and seeds. The seed samples the first exit on 16 fixed rays and fits the longest radius into 0.110–0.210 board units. Radii in descendants range from 0.048 to about 0.240. Positive samples in angular order keep the center inside a simple polygon. This approximation loses caves, fine details and the original starting vertex. Repeated expansion can erase much of a gesture's identity.

A flight combines four decisions.

1. Project each rival forward by a fraction of the planned closure time. The multiplier ranges from zero to 1.5. Closure takes 0.56–1.60 seconds plus a delay of up to 0.55 seconds, capped at two seconds total.
2. Consider individual anchors. Depending on the program, also try nearby centroids and midpoints with a distant neighbor. Clip destinations to keep the whole loop on the board.
3. Use actual polygon containment to score predicted pickups. The teaching purpose stays fixed. The strength of the preference can evolve. Prefer space away from the player's current position. When a partner is present, discount pickups close to it, penalize crowding and reward adjacent centers 0.18–0.32 units apart. These distances encourage crossing paths but do not guarantee it.
4. Return a single route. The interpreter cannot settle pickups, authorize a purchase, spend resources, inspect other game state or execute arbitrary instructions. The caller resolves what actually happens.

## Which changes survive

Each generation uses 6–16 proposals, controlled by the caller. One proposal, when there is room to grow, closes two thirds of the gap to maximum radius and tries both placement rules with full lead. Other proposals apply one or two edits. They can change the shape, targeting rule, lead, timing, partner spacing or specialization weight, or splice in a sector and closure time from another teaching card.

Training scores every proposal and the parent on six common synthetic skies. Only the best proposal faces the parent on ten further skies drawn from a separate random stream. Both totals must improve strictly. Ties and rejected proposals preserve the exact parent, including its policy. Reusing a key repeats a course. Fresh generations should have fresh keys.

For scoring, a star is worth one point and a blocked rival or enclosed seed is worth three. The chosen specialty earns triple points. Partner spacing in the preferred interval earns three. Objects within a small disk around the partner are excluded to approximate prior collection. These points have no cash value. The training simulator varies rival speed and uses reference positions at closure. It cannot reproduce player interference, exact collisions or all movement rules of the arcade.

On acceptance, each primary operator receives the signed count of training wins minus losses against the parent. Its new weight is 80% of its previous weight rounded to the nearest integer, plus one, that signed count and five more for the winner's primary operator, clipped to 1–32. A secondary edit can therefore share credit imperfectly. At the next search, misses, pairing and falling specialty counts adjust the proposal probabilities. A saturated loop cannot propose further growth. The decision uses supplied harvest counts, never a simulated payout. The policy itself has no separate guarantee of future benefit.

## Matched tournament

Run `node tests/genome.cjs` from the game directory to reproduce and compare the deterministic results with `evidence/genome.json`. The optional `--record` switch replaces the fixture. No browser or network is involved.

There were 48 synthetic lineages balanced across three purposes. Each experienced seven rounds and then faced 48 unfamiliar arenas, 2,304 per strategy. Each optimized strategy used 3,360 proposals and 28,896 board scores including parent comparisons. Instrumentation and counterfactual checks do not feed any contestant. The budget matches evaluations, not processor time. All adaptive pupils saw the same feedback scenes, but their own routes determined their harvest.

| Strategy | Mean points | Inherited minus strategy | Paired SE | Inherited wins / ties / losses by lineage |
| --- | ---: | ---: | ---: | ---: |
| Frozen seed with live targeting | 15.819 | +13.535 | 0.658 | 48 / 0 / 0 |
| Frozen seed with maximum circular reach | 26.443 | +2.910 | 0.274 | 47 / 0 / 1 |
| Direct optimization | 31.184 | −1.830 | 0.306 | 4 / 0 / 44 |
| Reset operator weights each round | 29.251 | +0.102 | 0.158 | 23 / 3 / 22 |
| Inherited program and weights | 29.353 | — | — | — |

The direct optimizer proposes whole programs from a fixed prior, including maximum reach, short duration, full velocity lead and dense placement search. It keeps the same strict promotion gate, but never uses its incumbent to generate proposals. The reset arm retains route edits and feedback while starting every round with the seed's operator weights. Frozen controls receive no search. Standard errors summarize paired differences over lineage means. The generator and the scoring rules are shared, so this is descriptive evidence about these simulations.

The inherited arm accepted 197 of 336 challenges. Its exam rejected 66 proposals that had won training. Resetting only its weights in an isolated counterfactual changed primary proposal counts in 280 rounds. This establishes that the weights affect search. The score comparison does not establish that they help. Much of the improvement over the seed was available just by increasing reach.

### Missed opportunities

Each held-out flight was rescored at its actual closing time using its actual shape on a 13 × 9 grid of feasible centers. The comparison also included the chosen center. The difference from the best observed placement measures missed opportunities with hindsight. This is a lower bound on regret relative to perfect continuous placement and includes movements the pilot could not predict.

| Arena family | Inherited mean | Direct mean | Inherited total missed points | Inherited below replay out of 576 |
| --- | ---: | ---: | ---: | ---: |
| Unfamiliar clusters | 34.873 | 37.095 | 1,050 | 8 |
| Curved rails | 33.214 | 34.615 | 817 | 3 |
| Sparse edges | 17.786 | 18.675 | 462 | 34 |
| Reversing rivals | 31.540 | 34.349 | 3,260 | 26 |

A bigger loop can miss objects near boundaries because the center must leave room for the whole outline. Reversals expose the limits of forward prediction. Neither success in a synthetic exam nor the recursive structure implies better performance on every sky.

An earlier exploratory run on 36 lineages informed the fixed opening challenger and saturation check. Its summary is retained as historical metadata in the fixture. The test recomputes the final comparison on fresh keys, not that historical run. Both studies used synthetic gestures and simulated harvests. No claim about human players or unrestricted self-improvement follows.
