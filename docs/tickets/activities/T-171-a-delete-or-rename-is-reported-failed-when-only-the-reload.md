---
category: bug
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-12-09
from: companions
blocked_by: []
---
# T-171: a delete or rename is reported failed when only the reload after it failed

A store's write (`activitiesStore.removeActivity`, `trailsStore.removeTrail`, and the companions
store's rename, merge and delete since `companions`) awaits the repository's write, then the reload
that publishes it (`commit()`, `republish()`). The write's transaction has committed by then, so when
only the reload rejects, the caller still receives the rejection: the walker sees "Could not delete
…" (or rename, merge) for a change that was applied, the `error` log line says the write failed, and
the list stays stale until the next reload.

Seen by reading the code during `companions` (Task 05), not on the phone.

To reproduce in Jest: mock the repository's delete to resolve and its list read to reject, call
`removeActivity` (or `removeCompanion`): the promise rejects though the row is gone.
