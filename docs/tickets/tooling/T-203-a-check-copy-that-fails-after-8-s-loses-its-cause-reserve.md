---
category: bug
size:
triage: needs-triage
priority:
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
