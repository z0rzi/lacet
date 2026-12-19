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
# T-201: closing the start sheet as its countdown ends still starts the recording

Found by reading the code while reviewing T-191, not seen on the phone.

`useStartSheet` says closing the sheet records nothing, but the countdown is cancelled only by the
sheet's `onDismiss` (`src/recording/useStartSheet.ts`), which gorhom calls once the closing move has
ended. Close the sheet by a swipe, its backdrop or back while less than that move is left on the
countdown, and it comes due during the closing: the recording starts all the same.

The window is the length of the closing move: 250 ms with gorhom's Android timing, about 530 ms by
calculation with the spring of T-191 (`src/components/sheetSpring.ts`).

**To reproduce:** press Start recording, touch no sport, and close the sheet in the last half second
of its countdown. Expected: nothing is recorded.

**Lead:** cancel when the closing starts rather than when it ends.
