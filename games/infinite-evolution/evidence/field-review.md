# Intelligence Field Ω · independent source review

I traced the controller, growth, economy, rendering, instructions and both languages in the source embedded in HTML with SHA-256 `1f41470d9ae803b39fb3fd9ae98b8c3e964203dc1e7d0b94c31c1566580e0635`. This review used source inspection only. Separate browser runs cover gameplay and rendering.

## Findings at this revision

| Priority | Source | Player impact |
| --- | --- | --- |
| Moderate | `src/flight.js` 268–273 | In a fresh third flight, pressing F, Enter and Enter again quickly sends Luma to the seed the parallel field is already tending. The second Enter can waste the advantage of splitting. Prefer an unassigned seed when available. |
| Moderate for screen readers | `src/flight.js` 107–116, 166–172 and `src/arcade.js` 47 | In an outage, the goal and sprite ask for Witness or Témoin, but the target button still says Verify or Vérifier. This can leave an assistive technology user searching for a missing action. Use the visible label for the button. |
| Low frequency | `src/flight.js` 8–10, 32–35, 148 and `src/logbook.js` 186–188 | A malformed JSON save can be replaced silently. Parsing leaves `saved` empty and the fresh save restores the storage flag before warnings are checked. Preserve the read failure until the player sees the warning. |
| Maintenance | `src/field.js` 71–84 and `src/flight.js` 98–103 | The cooperation pulse increment is unreachable. Crystals appear only after the third bloom, which skips neighbour pulses. The advertised partner service still applies in the economy. |

## Progression and scope

I found no forced progression dead end. The tutorial introduces three seeds, invention, proof, delivery and investment in both languages. Later flights offer five gardens, a three-site shelter, remote growth and optional delegation. Directed work is required to finish a bloom. Lost confirmations reopen the receipt after settlement. They cannot pay twice through normal play.

The purchase preview and installation use the same collector calculation. Service alternates between power and links from eight sectors. Missing service costs a sector. Reaching twelve requires both the stellar stage and the annual scenario. Continued upkeep preserves the protection, with no bonus dollars for the collector. The simulation has no live payment or AI service. Deterministic replay checks the economic record locally and cannot establish who played or how they navigated.

## Follow-up in the next revision

The guided path, dash and Enter now prefer unassigned seeds. The witness target has the visible label in both languages. The game remembers a save read error before starting the fresh flight. The unreachable pulse term is gone. The route regression reserves the nearest garden with a parallel field and verifies that the next suggested target changes. The eight-flight record and replay controls were added after this review.
