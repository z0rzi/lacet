---
category: refactor
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-19
from: phone-reservation
blocked_by: []
---
# T-206: reservation.ts and appSide.ts each hold several jobs

From the whole-branch review of phone-reservation, 2026-12-19. No behaviour is wrong.

- `tools/device-check/reservation.ts`: the rules of the state, its locked file, the waiting loop of the queue,
  and every text an agent is told. The pure state rules are a natural cut.
- `tools/device-check/appSide.ts`: the read of the published side, what keeps the phone with the owner, the
  retry rules of a hook, and the change of side. The change of side is a natural cut.

Beside it, optional: the toolkit knows a "busy" refusal by its first word (`isBusy` in `hookReply.ts`, the
text written in `src/checkHooks/dispatcher.ts`). A field on the reply would hold better.

**Triage, 2026-12-20.** Confirmed: `reservation.ts` is 386 lines and `appSide.ts` 218, each holding the jobs
listed above. Neither has changed since the review.

## Brief

**Summary:** `reservation.ts` and `appSide.ts` are cut by responsibility, with no change of behaviour.

**Current behaviour:** `reservation.ts` holds the rules of the reservation's state, its locked file, the queue's
waiting loop and every text an agent is told. `appSide.ts` holds the read of the published side, what keeps the
phone with the owner, the retry rules of a hook and the change of side.

**Desired behaviour:** the pure state rules of the reservation are a module of their own, and so is the change
of side. What each file keeps is one job. Every command prints and does what it did.

**Key interfaces:**
- `phoneReservation` and `PhoneReservation`: unchanged for their callers
- `putOnCopy`, `throwCopyAway`: unchanged for their callers

**Acceptance criteria:**
- [ ] The reservation's state rules are pure functions in their own module, tested without a file or a clock
- [ ] The change of side is in its own module
- [ ] The existing tests pass with no change to what they assert, imports aside
- [ ] `npm run verify` green, the cycles and unused-export gates included

**Out of scope:**
- The "busy" refusal known by its first word (`isBusy`): a change to the reply's format, not a cut
- T-203, which changes the wait in `appSide.ts`: whichever lands second follows the other
