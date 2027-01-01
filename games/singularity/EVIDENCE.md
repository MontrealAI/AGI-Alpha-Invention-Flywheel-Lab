# Qualification at source freeze

These are simulated inputs and local software checks. Human comprehension, enjoyment, perceived fairness, voluntary replay, long-term mastery and broad device support remain unmeasured. This is a bounded game experiment. There is no claim of general intelligence or global optimality.

## The invention

The prototype arena compared straight fire, a local gravitational lens, a swing and a converging bank shot. The same 25 skies presented 382 deliberate targets. A grid tested attainable combinations. A 3-gesture run per mode also exercised aim and release through the actual lab event handlers, a synthetic clock and native Canvas.

| Prototype | Aimed contact | Mean maximum catches | Distinct ordered contact lists | Mean endpoint shift for (+8,+5) |
|---|---:|---:|---:|---:|
| Direct | 40.8% | 6.24 | 682 | 18.69 |
| Lens | 28.5% | 5.24 | 553 | 16.49 |
| Swing | 45.0% | 6.00 | 844 | 26.11 |
| Bank | 100% | 6.56 | 1,015 | 29.90 |

Bank won the targeting and variety proxies. It was also most sensitive to slips. This was the prototype, before adding finite range, opponents or contested arrivals. See `evidence/prototypes.txt`.

The final rule adds a tactical reversal. After 52 units of lateral separation, a sufficiently definite crossing on steps 12 through 62 with an arrival lead of 8–145 units switches beam ownership. Wider time separations miss. Arrival times within 6 split a prize. Physical beams retain fuel and arrival times. The preview shows both outcomes and the switch marker. Nyx commits before your input. There is no hidden difficulty, user rating, timer, economy or comeback multiplier. The human may preview indefinitely, an intentional asymmetry. A 112-probe search can dominate the tested opponent.

Every uncontested or split catch consumes one star, exactly once. The sum of awards equals the sum of contacted star values. No tap, preview, replay, elapsed time or duplicate contact mints points. Each 12 shared catches adds 55 distance units. One cyan diamond per side earns 145 more. Both start at 1,040 and cap at 1,560. The ring stops at 44/48 until both cooperate. Losing a duel does not erase a joint accomplishment. Racing for the highest margin and lighting the sun have different best responses.

## Swarm and discovery

The 224 peripheral pilots correspond to scored proposals. Their orbital staging is illustrative. Colors indicate trajectory classes, brighter pilots mark survivors. Only the champion flies against the human. Each policy selects a star with offsets in a local mirrored frame, creating a concrete target even in a changed sky. Each new field re-evaluates the eight or fewer inherited elites, one prior player demonstration when available, landmark candidates and offspring. An archive holds the best current candidate in each of four route classes times two sides. This prevents an inferior same-cell replacement on that field, not regressions on every future sky.

The ten operators include sampling, adjustment, recombination and player-centered variation. The score weights solo catches, a counterfactual duel with the prior demonstration, relay access and path cost. Selection changes the proposal distribution itself. Each operator gets credit for distinct high-performing contact masks, smoothed toward exploration, and transmits those weights. Candidate activity is finite. The current player aim is unavailable during search. Pilots are lightweight policies without individual consciousness or external agents.

A discovery callout requires a new proposal beating the highest solo yield of **all** inherited pilots and the current player's solo yield. It excludes the player's previous demonstrated policy vectors. It is a local comparison, not evidence of discovering something new to science. The next field carries its exact landmark policy as an optional ring. Lineage exports all 1,568 candidate rows plus parent references, operator weights and the seven inputs. For descendants shared across sessions the transmitted starting pool is the ancestry boundary.

## Matched evaluation

`study-64.json` and `study-224.json` retain paired results. Each budget has 192 independent seed indices 4200–4391, eight development skies and four new skies from a held-out seed per index. Adjacent skies share transformed landmarks. A common separate opening scenario supplies a frozen trained population and literal replay coordinates. Every arm evaluates B trajectories per sky, including inherited candidates. The fixed 1,040 range removes infrastructure effects. The metric below is solo contact value of the chosen route, averaged over the last four skies. Forecast paths and controller overhead are outside this trajectory budget. These comparisons control search evaluations, not CPU cycles. Independent units for the standard errors are seed indices, not individual flights.

| Search | 64 | 224 |
|---|---:|---:|
| Inherited proposal weights | 13.914 | 14.956 |
| Reset weights across the campaign | 13.969 | 14.898 |
| Without recombination | 14.039 | 14.935 |
| Without inherited archive | 13.747 | 14.930 |
| Without human forecast and teaching | 14.042 | 15.086 |
| Static landmark stencil | 14.073 | 14.898 |
| Frozen opening policies | 13.458 | 14.534 |
| Absolute replay | 12.755 | 14.162 |
| Uniform sampling | 13.240 | 14.461 |
| Grid | 13.375 | 14.669 |
| Direct multistart elite refinement | 14.021 | 14.917 |

At 224, the paired difference against replay was +0.794 (SE 0.065), against direct +0.039 (0.053) and against the reset campaign +0.057 (0.046). At 64, direct led by 0.107 (0.070). In the stricter fork the candidate library, random seed, archive, tutor, field and budget are identical. Only the ten proposal weights reset. Differences were +0.031 (0.049) and +0.016 (0.043). **No reliable mean recursive advantage is established.** Removing the tutor improved solo yield in the larger budget. At 224, actual contested Nyx yields averaged 12.707 for inheritance, 12.733 for reset, 12.569 for direct and 12.876 without the tutor. This is a predictable artificial player, not a human population. The no-tutor ablation removes the forecast as well as its source, so its fitted objective is not directly comparable.

A counterexample to inevitable stagnation is index 4200, field 11, seed 102405589. At 224 evaluations the best archived solo yield was 14, the same-state weight reset achieved 16 and the child targeting (415,874) reached 18. The paired file includes failures. This witness was selected after running the comparison.

Earlier engine experiments in `evidence/` are retained. Mean and rare (24 development seeds each) use before.patch and rare.patch respectively. Thread and tail use thread.patch (24 development seeds and 96 subsequent seeds starting at 1500). Mask uses the final engine on 60 development seeds. Apply one patch with `patch engine.js < evidence/before.patch` to a disposable copy to restore the earlier engine for that comparison. Use the corresponding N, B and offset. Early example-selection rules were tightened to require all archived pilots in the final study. Changes to example selection do not affect the paired scores. Do not pool these exploratory runs with the final holdout.

## Demanding simulated players

`test.cjs` drives 19 conditions over 64 matched seeds each. Each session has seven flights. The switch-off control changes settlement in player previews while keeping the same opponent code and adaptation rules. A different player choice can change subsequent opponents. No pressure to replay is simulated.

| Profile | Races won / 64 | Solar cities / 64 |
|---|---:|---:|
| Impatient single-star tap, exact | 0 | 37 |
| One thumb ±28 units, exact | 0 | 40 |
| Same noise with local assistance | 4 | 44 |
| Noisy opening and discovery rings, one try | 18 | 42 |
| Same guide plus up to three noisy previews | 48 | 42 |
| Six unassisted proposals | 32 | 42 |
| Arcade, 16 proposals | 55 | 31 |
| Precision, 42 proposals | 63 | 22 |
| Margin optimizer, 112 proposals | 64 | 13 |
| Relay specialist, 28 proposals | 37 | 63 |
| Same coordinate every time, exact | 0 | 7 |
| Always orange, noisy and assisted | 30 | 12 |

With the exchange removed, six-probe wins fell from 32 to 5 and arcade wins from 55 to 34. Each assisted preview considers the same nine nearby offsets, except for a direct hit on the visible ring. These are different input budgets. In the three-preview profile, 66 of 123 losses with a following flight were followed by a win. Of 203 discovery opportunities, moving the learned policy to the new field beat replaying the old coordinates 124 times, by a mean +2.73 solo points over all 203. Only 36 matched or exceeded the original pilot’s solo yield. This measures machine transfer, not a person's ability to learn.

## Execution checks

The delivered HTML’s own code ran with native Canvas and a small event shim in `play.cjs`. Pointer drags, a cancelled contact, pause, blocked audio, keyboard launch, final card, replay, mixed swarm, rematch, corrupt fragment, blocked storage, quota failure and damaged saved text are exercised. The same English and French input sequence scored 56–82 and a mixed swarm changed the result to 55–75. The old score on the same pointer inputs before assist was 30–92. A synthetic event loop is not browser, hardware, touch, screen-reader or latency qualification. Separate deployment and real-browser results belong in the release readback.

The trailer run was deliberately selected, not a representative draw. Seed 765840 opens with a swap, pilot 13 improves from a previous best of 14 to 16 on flight two, and using that landmark rule on flight three wins 14–8. Three relays and 48 charged sectors yield a final 86–78. `feature.cjs` recreates the gestures and verifies exact replay.

### Adverse replay sweep

`node stress.cjs 128` exercised 128 full seven-flight games (fresh, inherited and mixed starts) and 20,608 hypothetical duels including corners, center, bottom and random gestures. It checked the archive winners against all candidates in their cells, parent ordering, playable aims, range, no duplicate settlement, split awards, relay conditions and challenge re-simulation. All 128 matched on full engine state. There were 145,144 hypothetical contacts including 2,229 splits, 2,273 switches and 2,152 links. The longest tested challenge fragment was 291 characters. These scripted replays do not count toward the voluntary rematch metric.
