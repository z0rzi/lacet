---
category: bug
size: S
triage: rejected
priority: later
origin: agent
filed: 2026-12-19
from: phone-reservation
blocked_by: []
---
# T-204: a GPX shared to On Foot while a check copy is forgotten there is lost by the way back

Read in the code on 2026-12-19 by the whole-branch review of phone-reservation, not reproduced. Only a build
with check hooks is concerned.

The app is closed, its data still on a check copy, the phone unplugged. The owner shares a GPX to On Foot from
another app. The share is taken at its first read (`ShareIntentModule.kt`), then the app restarts on the
owner's data, and the import does not come: the file has to be shared again.

**Triage, 2026-12-20.** Confirmed by reading the code, not seen on the phone: `getInitialShareIntentUri` clears
the intent's action at its first read, which the copy's runtime makes; the return to the owner's data then
restarts the JavaScript in the same activity, and the new runtime reads no share.

## Rejected

Declined by the owner (2026-12-20): only the owner's phone is concerned, with a check copy left behind and a share as the first thing done; the file is shared again, and nothing is lost.
