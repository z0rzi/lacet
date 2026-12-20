---
category: bug
size: S
triage: rejected
priority: next
origin: agent
filed: 2026-12-14
from: rating-and-weather
blocked_by: []
---
# T-183: devcheck tap with the keyboard open taps a control the keyboard hides, and hits the keyboard

Seen in the rating-and-weather device check of 2026-12-14 (run with T-146's toolkit). On the save
form, after `clear` and `type` into the name field, the keyboard stayed open. The reader still listed
the stars hidden under it, and `tap '4 stars'` landed on Gboard's toolbar, opening its clipboard panel
instead of setting the rating. A `back` to close the keyboard first made the tap work. `tap` never
reads whether the keyboard is shown, so it taps a control's bounds even when the input method covers
them. Same cause as T-172 (`scroll` dragging across the keyboard), another command.

Reproduce: end a recording to the save form, tap the name field so the keyboard opens, then
`devcheck tap '4 stars'` (the stars sit under the keyboard).

## Rejected

Duplicate of T-198, which takes the keyboard case in: one rule refuses a tap on a point that anything covers (owner, 2026-12-20).
