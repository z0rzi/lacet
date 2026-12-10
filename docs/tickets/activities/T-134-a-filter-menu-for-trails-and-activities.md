---
category: enhancement
size: M
triage: needs-grilling
priority: later
origin: owner
filed: 2026-11-28
blocked_by: []
---
# T-134: a filter menu for trails and activities

Wanted (owner, brainstorm of 2026-11-25 to 2026-11-28, parked as T-132): the lists of trails and
activities can be filtered. No filter menu exists today; the only filter in the app is the debug
log's chips.

What T-132 settles for it: the filter reads the fields of T-132's registry (effort, rating,
weather, people, tags) and the activity type (T-131), and offers a field as long as some activity
has a value for it, whether or not the field is still asked on save. Hence the order: T-132's
fields first.

Found by the scan of 2026-11-28: effort (`schema.ts:22`) and a trail's difficulty (`schema.ts:6`)
could be filtered on today. The map's overview toggles (D104) already hide trails or activities
from the map; T-127 (rejected, "the Trails layer was off") is the precedent of an item hidden by a
toggle and read as lost.

**Triage, 2026-12-10.** T-132's condition is met. Of the fields, effort (optional, switchable) and companions exist; rating, weather and tags are T-157 and T-159.

## Open decisions

- Settled (owner, 2026-11-28): its own Ticket, after T-132; a field is offered when some activity has a value for it.
- Whether the filter acts on the lists only, or on what the map shows too, beside the overview toggles: *worth more brainstorming*
- Where the menu lives and how an active filter is shown, so a filtered list never reads as lost items: *fine for grilling*
- Which fields filter trails (difficulty, the average rating, distance, gain) and which activities: *fine for grilling*
- How several filters combine, and whether sorting comes with it: *fine for grilling*
- Whether a filter survives a restart: *fine for grilling*
- What a filter on a field does when that field's feature is switched off: *fine for grilling*
