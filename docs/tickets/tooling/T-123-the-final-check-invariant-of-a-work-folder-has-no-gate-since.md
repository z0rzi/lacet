---
category: tests
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-11-24
from: "Tracker migration, 59a21b8"
blocked_by: []
---
# T-123: the final-check invariant of a Work folder has no gate since the Tracker migration

The migration to the Tracker standard (`59a21b8`) deleted `src/architecture/planItems.ts` and its
test, which enforced the device-criterion rules on the old plan folders: exactly one item with
`final_check: true`, carrying the highest number, holding every `Device:` line, reached by every
other item through `blocked_by` and blocked by none. `tickets check` validates a Task's format but
not these rules, so they now live as prose only, in `docs/agents/ticket-tracker.md` (Project
extras, "Device criteria and the final check"). A Work folder that puts a `Device:` line in an
ordinary Task, or two final checks, now passes `npm run verify`.

To decide: re-gate the rules as an architecture test over `docs/work/*/NN-*.md` (the old
`planItems.ts` in git history is the starting point, its `closes` and item checks dropped since
`tickets check` owns them), or leave them to review.
