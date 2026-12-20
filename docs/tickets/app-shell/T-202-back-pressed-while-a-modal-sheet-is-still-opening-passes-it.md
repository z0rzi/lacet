---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-12-19
from: T-191
blocked_by: []
---
# T-202: back pressed while a modal sheet is still opening passes it by

Found by reading the code while reviewing T-191, not seen on the phone.

`useSheetBackDismiss` (`src/components/useSheetBackDismiss.ts`) takes a modal sheet for open from its
`onChange` index, which gorhom gives once the opening move has ended. Until then back is not the
sheet's: it goes to what is under it, the open map card or the navigation, and on the Map with the
card collapsed it can leave the app.

The window is the length of the opening move: 250 ms with gorhom's Android timing, about 530 ms by
calculation with the spring of T-191 (`src/components/sheetSpring.ts`).

**To reproduce:** on the Map, card collapsed, press Open map layers then back at once. Expected: the
layers sheet closes and the Map stays.

**Lead:** take the sheet for open from the moment it is presented.

**Triage, 2026-12-20.** Confirmed in the code, not seen on the phone: `useSheetBackDismiss` starts at index -1
and moves only on the sheet's `onChange`. `ModalSheet` is its only user, so every modal sheet has the gap.

## Brief

**Summary:** back pressed while a modal sheet is opening closes that sheet.

**Current behaviour:** a modal sheet counts as open from its `onChange` index, given once the opening move has
ended. Until then back goes to what is under it: the open map card, the navigation, or out of the app.

**Desired behaviour:**
- From the moment it is presented until it is dismissed, a modal sheet takes back, which dismisses it.
- Back during the closing move does not reach the sheet twice, and once the sheet is gone back is again what is
  under it.

**Key interfaces:**
- `useSheetBackDismiss` and `modalSheetOpen`: what counts as open
- `ModalSheet`: the one place that wires it, so every modal sheet follows

**Acceptance criteria:**
- [ ] Test-first: back after the sheet is presented and before its `onChange` dismisses the sheet. Fails today
- [ ] Back on an open sheet dismisses it, and back after it is dismissed is not handled by it, as today
- [ ] `npm run verify` green
- [ ] Device: on the Map with the card collapsed, Open map layers then back at once leaves the Map in front with no sheet

**Out of scope:**
- The map card, which is not a modal sheet
- The start sheet's countdown (T-201), in the same component: build the two together if one change serves both
