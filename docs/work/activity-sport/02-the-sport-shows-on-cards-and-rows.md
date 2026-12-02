---
status: open
blocked_by: [01]
---
# 02: a card and a list row show the sport

Spec: Implementation Decisions, "Where it shows" (the card of a saved activity or a trail, list
rows). Existing shape: the shared list row and the shared title row.

**What to build:** the open card of a saved activity or of a trail shows the sport's name in the
accent colour before the name, through the shared title row, with no pencil. The shared list row
takes its icon from the row it is given, so an activity's row shows its sport's icon and a trail's
its intended sport's, in the two lists, a family's list and a cluster's list. The pill is
unchanged. Every stored row being a hike, every row shows the hiker until a later Task gives
another sport.

- [ ] The shared list row has no icon of its own left: each caller gives its sport's
- [ ] The title row shows the sport for an activity and for a trail from one implementation
- [ ] The sport word uses the accent colour for every sport
- [ ] No file added or changed compares a sport to a code: the gate of 01 stays green
- [ ] `npm run verify` green
