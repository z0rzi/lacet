---
category: tests
size: S
triage: ready-to-implement
priority: next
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

Triage (2026-11-25): no Work folder exists today, so nothing breaks yet; the next `/to-spec`
writes one. The old gate is `planItems.ts` (194 lines, with `markdownItems.ts`) and its test (476
lines) at `59a21b8^`. The Tracker's Task format differs from the old items: `blocked_by` holds Task
numbers of the same folder, and the `closes` and format checks belong to `tickets check`. Owner,
2026-11-25: re-gate it.

## Brief

**Summary:** `npm run verify` fails a Work folder whose Tasks break the final-check rules of
`docs/agents/ticket-tracker.md` (Project extras, "Device criteria and the final check").

**Current behaviour:** the rules are prose only; a Task with a `Device:` line that is not the final
check, two final checks, or a final check another Task waits on all pass `npm run verify`.

**Desired behaviour:** an architecture test reads every `docs/work/*/NN-*.md` Task and, per Work
folder, reports each broken rule with the file and the rule:
- a device criterion is a checkbox line whose text starts `Device:`, outside a fenced code block;
- a folder with a device criterion has exactly one Task with `final_check: true`, and every device
  criterion is in it;
- `final_check: true` on a Task with no device criterion is a violation;
- the final check carries the folder's highest number, no Task lists it in `blocked_by`, and every
  other Task is in its `blocked_by`, directly or through the Tasks it lists;
- a folder with no device criterion and no final check passes.
No Work folder at all passes. What `tickets check` already enforces (frontmatter keys, `status`,
`closes`, the file name) is not checked again.

**Key interfaces:**
- A pure checker in `src/architecture/` taking parsed Tasks and returning violations, with its
  architecture test beside the other gates; the old `planItems` gate in git history is the starting
  point.

**Acceptance criteria:**
- [ ] The checker is TDD'd: one test per rule above, each failing case named by file and rule
- [ ] A `Device:` line inside a fenced code block, or in prose that is not a checkbox, is not a device criterion
- [ ] A folder whose final check is reached only through a chain of `blocked_by` passes
- [ ] The architecture test runs in `npm run verify` and passes on today's tree (no Work folder)

**Out of scope:**
- What `tickets check` validates
- The rules themselves, which stay as `docs/agents/ticket-tracker.md` words them
