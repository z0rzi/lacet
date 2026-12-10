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
# T-172: devcheck scroll with the keyboard open drags across it and swipe-types into the focused field

Seen in companions' final check (2026-12-09, `.scratch/device-checks/2026-12-09/12-suggestions-scrolled`).
`devcheck scroll down` drags the largest list on screen by a third of its height; with the keyboard
open, the drag crosses the keyboard, which takes it as a swipe-typed word: the focused field's
`DEVCHECK` became `DEVCHECK de`, and the form did not scroll. The drag should stay out of the input
method's area (or the command refuse while the keyboard is shown).

Reproduce: open the save form, tap a text field so the keyboard opens, `devcheck scroll down`.
