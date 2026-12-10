---
category: enhancement
size: S
triage: rejected
priority: later
origin: agent
filed: 2026-12-08
from: feature-list
blocked_by: []
---
# T-168: the device-check toolkit cannot clear or replace a prefilled text field

Seen in feature-list's final check (2026-12-08). The save form's name field comes prefilled ("Hike
on Dec 8, 2026", "Hike along <trail>"). `devcheck type` appends at the cursor, the text toolbar's
Select All is not readable by the toolkit, and raw key input is outside the skill's rules. So a check
cannot blank the name (the "A name is needed." hint under a disabled Save stays unobserved), nor
save through the form under a `DEVCHECK ` name, which `cleanup` needs; a form save with a
description linked to a trail had to be checked on the owner's own data, read only.

Reproduce: `record start`, `record pause`, open the save form, `tap` the name field, `type 'x'`:
the name becomes the prefilled text followed by `x`.

## Rejected

Duplicate of T-146, whose `clear` command covers it; this Ticket's evidence was moved there.
