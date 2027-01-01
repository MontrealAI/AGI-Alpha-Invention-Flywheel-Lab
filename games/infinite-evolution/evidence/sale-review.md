# V3 first sale regression probe

A local Chromium 143 run at 1440×810, DPR 2, offline with WebGL disabled. No macOS reproduction is claimed.

In normal play, the Delivered! state had zero active targets. Three upgrade choices appeared after 794 ms with mouse, 734 ms with Enter, 159 ms with reduced motion. All continued into the next flight with one settled order.

V3's phase 5 waits for the animation loop to exhaust 740 ms of simulated time in increments capped at 90 ms before opening a modal. Injecting 450 ms delays on callbacks after delivery extended the gap to 4.23 seconds. Suppressing callbacks at delivery left no controls until pressing P and choosing the upgrade action or reopening the file. Both recovery paths preserved one receipt and allowed reinvestment. Reload was required to resume flight after the deliberately stopped animation loop. Injecting a failure of showModal also yielded a closed panel with three invisible buttons.

The exact cause on the reported Mac remains unknown. This revision renders an inline, keyboard-accessible chooser synchronously from the saved pending receipt, including on reload. 

## Arcade follow-up

The default game now builds the three live buttons from the pending receipt during settlement itself. A load of a pending receipt restores the buttons. Keys 1 through 3 buy directly. An Enter press carried over from guidance must not spend a receipt. Keyboard players can also highlight a choice with arrows and confirm with Enter. In an intermediate build, repeated guidance input could buy before the player saw the panel. This occurred in both Chromium and WebKit. A separate Firefox capture crashed while taking a screenshot. Screenshots are optional in the engine tests.

The [fault injection results](continuation.json) use the exact release file with Chromium, two input profiles, blocked animation callbacks at the sale and an exception if the checkout tries to open a modal. The test checks actual hit targets at settlement, exercises a purchase and reloads before flying again. See [tests/continuation.cjs](../tests/continuation.cjs) and [tests/arcade.cjs](../tests/arcade.cjs).

## Feedback visibility

A desktop and touch recording exposed floating notices with an empty background when a loop or rival supplied a plain coordinate with no palette. They now use explicit gold, cyan or pink foregrounds and try to avoid nearby notices. The [label regression](labels.json) renders five cues per language on the real canvas, checks the colour used by fillText and counts bright interior pixels. It complements the end-to-end mouse and touch exercises.
