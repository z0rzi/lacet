---
areas: [activities, app-shell, elevation, map, offline, recording, settings, tooling, trails]
end_gates: ["npm run verify", code-review]
squash_on_close: true
---
# Ticket tracker

This project keeps its Tickets and its work in progress to the Tracker standard:
`~/.claude/skills/setup-ticket-tracker/STANDARD.md`. Read it before touching `docs/tickets/`
or `docs/work/`. The `tickets` script is beside it: `tickets --help` gives its commands.

## Project extras

### Outside reports go to GitHub Issues

The Worklist holds every internal finding: a review pass, a sweep, a device check, a field
observation or an idea of the owner's. GitHub Issues on `z0rzi/on-foot` holds only reports from
**outside** the development process, a reporter who needs a reply, and holds nothing today. The
test is who needs to read it, never how user-visible the bug is. Never file internal work there:
the repo is public, and an issue board syndicates every ticket opening and closing to its feed.

- Use the `gh` CLI (authenticated as `z0rzi`): `gh issue view <n> --comments`,
  `gh issue comment`, `gh issue edit --add-label/--remove-label`,
  `gh issue close <n> --reason completed` or `--reason "not planned"` with a comment saying what
  landed or why not.
- The labels do not exist yet. Before the first triage, create the standard's labels
  (`needs-triage`, `needs-investigation`, `needs-human`, `needs-grilling`, `ready-to-implement`,
  `rejected`) with `gh label create <name>`.
- An outside report that becomes internal work gets a Ticket whose `from` cites the issue by
  number, and the issue is closed with a comment when the work lands. Neither copies the other's
  evidence.

### Device criteria and the final check

A **device criterion** is an acceptance line only the phone can tick, a checkbox whose text
starts `Device:` (`- [ ] Device: the puck follows the walk`). A line that mentions the device in
another sense, or one in a fenced code block, is not one.

- A Work folder's device criteria live in one Task only, its **final check**: the Task with
  `final_check: true` in its frontmatter, numbered last, listed in no Task's `blocked_by`, and
  blocked by every other Task, directly or through Tasks that block it. Its body lists the device
  criteria grouped by the Task they come from, then the waits and the owner's feel items. A Work
  folder with no device criterion has no final check.
- A worker on any other Task does no device work: no build for the phone, no install, no check.
  A Task whose change needs the phone to confirm puts its `Device:` line in the final check.
- The final check is dispatched once, after the last code review, on the integrated build, with a
  check plan copied from its body (`.claude/skills/device-check/BRIEF.md`).
- A defect it finds is fixed by a Task or a fix on the work's branch, then re-checked on one new
  build: the failed claims and those the fix can touch. A fix Task takes the final check's number
  and the final check the next one, so it stays last.
- The claims it could not confirm, the owner's feel items among them, go to
  `docs/device-checks.md` before the Close-out, as one entry for the work: a bold lead naming it
  and its spec, what was confirmed and when, what stays owed.

### Review reports

`docs/reviews/<date>-<name>.md` holds dated review snapshots. `docs/reviews/2026-09-10-full-review.md`
stays authoritative for the findings it raised: its rows hold the evidence and are ticked in place,
and a Ticket from it says so in `from` (`from: "[[2026-09-10-full-review]]"`). A finding ruled
`accept` or `none` is not open work and has no Ticket; its ruling lives in the report.

### Old IDs

Before 2026-11-06 IDs carried a prefix (`IDEA-18`, `PROP-46`, `FIELD-5`) on a counter already
shared, so `T-<n>` names the same Ticket. Commits, specs and reports that cite the old name are
not rewritten.
