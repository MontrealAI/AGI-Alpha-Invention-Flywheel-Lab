# Independent arcade input review

Reviewed 31 December 2026 in fresh, offline Chromium 143.0.7499.0 contexts. Source build SHA-256 `29acf06a033077a465fd5577c85af88a87058e1f36f4eeeaa05169793203452f`. All three contexts opened in the default pixel mode. No remote requests or uncaught game errors appeared.

| Profile | Observed result |
| --- | --- |
| English, 1280 × 720, keyboard only | PASS. Tab and Enter focused flight. Right arrow, A, up arrow and S moved the character. P paused and Escape resumed. Space and Enter completed two full flights from first leaf through delivery. Tab and Enter purchased relays and shielding. Focus returned to flight both times. Generation 3 showed $9.21k net. |
| Québec French, 360 × 780 touch emulation, reduced motion, WebGL 2 | PASS. Swiped, tapped, dashed, collected research and settled two orders with net amounts of $1,227 and $12,292. Chose curiosity then solar drive. p5 1.11.3 and Three r159 initialized. |
| English, 320 × 568 touch emulation, normal motion, p5 and WebGL disabled | PASS. Completed the circuit and reinvested the $1,289 simulated net in instruments with the Canvas fallback. |

Both touch tests passed the language round trip, pause, motion and sound controls, guide, recovery before and after investment, expanded receipt, rotation bounds check and reset with reload. The separate keyboard exercise used only ordinary key events and read visible prompts and focus. The mobile checks used the project's browser suite. These are automated tests on emulated screens, without a physical phone or a first-time human panel.

## Adverse observations

- **Layout needs refinement.** The instruction bar touched or partially covered the bottom of the Verify label at 1280 × 720 and 320 × 568. After rotating the French profile to 780 × 360 at the start of generation 3, the character overlapped the security label and a leaf was hard to locate. Bounds tests alone missed those overlaps.
- **Performance varied.** The short French sample under shared software rendering averaged 14.4 frames per second with a 16.7 ms median and a 200 ms 95th percentile over 24 intervals. The English fallback averaged 59.3 over 83 intervals. The workloads and settings differed, so these measurements cannot establish a device frame rate or the cost of a specific library.
- **Discoverability.** The opening objective and dotted path are clear. The opening keyboard prompt could surface the Enter shortcut. Compact sales, costs and net amounts are rounded independently, so the displayed subtraction can appear off by a small amount. Exact mobile ledger arithmetic passed.

## Follow-up after layout and amount changes

Rebuilt from source, SHA-256 `256a35aa4f31aba2f9c8214c0703342f0d063ff0276fa3f5ece2bdf60aeca8a8`.

- **Keyboard PASS.** Two more deliveries and upgrades reached generation 3. The new opening layout left space below Verify. The second payment now showed exact amounts of $9,924 less $2,910, yielding $7,014.
- **Small touch fallback PASS.** At 320 × 568 the starting Verify tag had clear separation. The visual-mode switch and first complete flight both worked. On rotation to 568 × 320, two bonus tag borders touched and the player name tag partly covered a nearby station. This was a legibility issue. All input remained operable.
- **Isolated Pages staging PASS.** The game and WebP card survived an exact byte comparison with the staged files. A broken relative link, missing fragment, external script and symlinked poster were refused by the site builder on a reduced set of publication inputs. Full repository qualification and public delivery are separate.
- **French touch retest PASS.** The revised build supported two complete 360 × 780 flights including both art modes, retained receipts and restart. All three leaves and the security label were visible after rotation to 780 × 360 in this new seed. This sample averaged 37.5 frames per second over 55 intervals, with a 16.7 ms median and 66.7 ms 95th percentile. The revised English fallback averaged 52.9 over 74 intervals.
