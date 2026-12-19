---
category: bug
size:
triage: needs-triage
priority:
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
