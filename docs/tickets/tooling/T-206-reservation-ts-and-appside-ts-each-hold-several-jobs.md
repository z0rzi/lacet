---
category: refactor
size:
triage: needs-triage
priority:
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
