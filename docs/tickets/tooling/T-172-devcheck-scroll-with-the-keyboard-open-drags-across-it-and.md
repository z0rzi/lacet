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
# T-172: devcheck scroll with the keyboard open drags across it and swipe-types into the focused field

Seen in companions' final check (2026-12-09, `.scratch/device-checks/2026-12-09/12-suggestions-scrolled`).
`devcheck scroll down` drags the largest list on screen by a third of its height; with the keyboard
open, the drag crosses the keyboard, which takes it as a swipe-typed word: the focused field's
`DEVCHECK` became `DEVCHECK de`, and the form did not scroll. The drag should stay out of the input
method's area (or the command refuse while the keyboard is shown).

Reproduce: open the save form, tap a text field so the keyboard opens, `devcheck scroll down`.

**Triage, 2026-12-10.** Confirmed: the scroll plan drags the largest list by a third of its height
and never reads whether the keyboard is shown, so the drag can start or end on it.

## Brief

**Summary:** `devcheck scroll` never drags across the on-screen keyboard.

**Current behaviour:** with the keyboard open, `scroll down` drags through it; the keyboard takes the
drag as a swipe-typed word into the focused field, and the list does not scroll.

**Desired behaviour:** with the keyboard shown, the drag stays inside the part of the list above it.
When that part is too short to drag, the command refuses, naming the keyboard, and sends no gesture.

**Key interfaces:**
- The scroll plan (`scrollPlan`): takes the keyboard's area when one is shown

**Acceptance criteria:**
- [ ] With a keyboard area given, the planned drag lies wholly above it (unit-tested)
- [ ] A list whose visible part above the keyboard is too short is refused, no gesture sent (unit-tested)
- [ ] With no keyboard, the plan is unchanged (unit-tested)
