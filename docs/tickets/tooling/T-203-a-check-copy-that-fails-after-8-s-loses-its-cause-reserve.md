---
category: bug
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-19
from: phone-reservation
blocked_by: []
---
# T-203: a check copy that fails after 8 s loses its cause: reserve says the app did not restart

Read in the code on 2026-12-19 by the whole-branch review of phone-reservation, not reproduced.

A check hook's reply has 8 s. When `make-copy` takes longer and then fails (no room left, say), the reply
that carries the cause is already lost. `reserve` then waits 60 s for the restart (`untilOn` in
`tools/device-check/appSide.ts`) and ends with "On Foot did not restart on the check copy", where the spec
asks for the cause. The app's debug log has it. The owner's data is untouched.

One way: the app publishes why the last copy failed in `side.json`, and the wait reads it there.

**Triage, 2026-12-20.** Confirmed in the code, not reproduced: `changeSide` goes on to `untilOn` when the hook's
reply is lost, and `untilOn` reads only which side the app is on, so it ends on "Lacet did not restart on the
check copy within 60 s".

## Brief

**Summary:** a check copy that could not be made says why, however long it took to fail.

**Current behaviour:** `make-copy`'s reply is lost after 8 s. A copy that fails later leaves `reserve` waiting
60 s, then ending on "Lacet did not restart on the check copy". The cause is only in the app's debug log.

**Desired behaviour:**
- The app publishes why the last copy failed beside the side it publishes, and the wait ends on it as soon as it
  is there, with that cause.
- The cause of an earlier failure is never taken for this one's: a new copy clears it before it starts.
- The cause is the error's class or a fixed phrase, never a path with data or a coordinate.
- An app that does not restart and publishes nothing is reported as today.

**Key interfaces:**
- `publishSide` and the published side the toolkit reads: the last copy's failure
- `untilOn`: ends on it

**Acceptance criteria:**
- [ ] Test-first on the toolkit: a failure published during the wait ends it at once with the cause
- [ ] A failure published before this copy was asked for is not reported
- [ ] Test on the app's side: a `make-copy` that throws publishes its cause, and the owner's data stays open
- [ ] `npm run verify` green

**Out of scope:**
- The 8 s limit of a hook's reply
- Retrying a copy that failed
