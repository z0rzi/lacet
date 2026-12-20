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

**Triage, 2026-12-20.** Confirmed in the code, not seen on the phone: `useStartSheet` gives its countdown's
`cancel` to the sheet's `onDismiss` alone, and its `start` refuses only a second start of one presentation, not
a start that comes due while the sheet closes.

## Brief

**Summary:** a start sheet the walker is closing never starts a recording.

**Current behaviour:** the countdown is cancelled by the sheet's `onDismiss`, called once the closing move has
ended. When less than that move is left on the countdown, it comes due during the closing and the recording
starts.

**Desired behaviour:**
- The countdown stops when the closing starts, whether by a swipe down, the backdrop or back.
- A drag on the sheet that is let go and returns open is not a closing.
- A tap on Start, and the countdown reaching its end on an open sheet, start the recording as today, once.

**Key interfaces:**
- `useStartSheet`: what cancels the countdown
- `ModalSheet`: may have to tell its user that a closing has started, beside `onDismiss`

**Acceptance criteria:**
- [ ] Test-first: a closing that starts before the countdown is due, and ends after it, starts nothing. Fails today
- [ ] A start by tap and a start by countdown on an open sheet each start one recording
- [ ] Presenting the sheet again after a closing runs a fresh countdown
- [ ] `npm run verify` green
- [ ] Device: the start sheet closed by back in the last half second of its countdown leaves no recording (`state`)

**Out of scope:**
- The countdown's length and look
- Back during the opening move (T-202), in the same component: build the two together if one change serves both
