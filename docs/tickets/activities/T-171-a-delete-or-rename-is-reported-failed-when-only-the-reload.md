---
category: bug
size: S
triage: ready-to-implement
priority: later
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

**Triage, 2026-12-10.** Confirmed in `activitiesStore.removeActivity`: `deleteActivity` then
`await commit()`, whose `loadActivities` rejection reaches the caller. The same shape is in the
trails store's remove and the companions store's rename, merge and delete. Seen only in code.

**Note, 2026-12-20 (T-196).** A rename or a merge now also starts from a chip of the save form, where a
false failure costs more than a wrong toast: the form keeps the old name selected, since it was told the
rename failed, and the save then stores that old name again as a new companion or tag. Found by the review
of T-196, by reading the code.

## Brief

**Summary:** a write that committed is reported done, even when the reload that publishes it fails.

**Current behaviour:** when the repository's write succeeds and the list reload after it rejects, the
store's operation rejects: the walker sees "Could not delete …" (or rename, merge) for a change that
was applied, and the log says the write failed.

**Desired behaviour:** the operation resolves once its write has committed. A failed reload after it
logs its own `warn` line (naming the reload, not the write) and leaves the list as it was until the
next reload. A failed write still rejects, as today.

**Key interfaces:**
- The activities, trails and companions stores' delete, rename and merge operations, and their
  shared reload-and-publish step (`commit`, `republish`)

**Acceptance criteria:**
- [ ] Write resolves, reload rejects: the operation resolves and a `warn` line names the failed reload (unit-tested per store)
- [ ] Write rejects: the operation rejects and nothing is reloaded, as today (unit-tested)
- [ ] The next successful reload publishes the change (unit-tested)
