---
category: bug
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-11-25
from: T-97
blocked_by: [T-97]
---
# T-125: the graph, the arrows and the ahead lines read a trail walked in reverse the way it is walking

Split from T-97 (owner, 2026-11-24). T-97's matcher decides, per the owner's rulings of 2026-11-10,
when a hike is walked against the trail on ground covered once ("the trail reversed", T-96's rule),
and gives a reversed flag beside the puck's `s`. This Ticket is what reads that flag: the elevation
graph, the direction arrows on the map, and the open card's ahead lines (`trailAhead`, which counts
toward the trail's own end, `leftMeters: profile.totalDistance - at`).

Proposed in T-96, not ruled: the flag is per recording, and the stored trail is not touched.

Overlap: T-98 (parked idea, the distance left on a loop started away from its drawn start) changes
what the same ahead lines count toward on a loop; a design here should leave it reachable.

## Open decisions

- The elevation graph on a reversed trail: the profile mirrored so the walker moves left to right, or drawn as is with the puck running right to left: *fine for grilling*
- The direction arrows on a reversed trail: flipped for this recording, or hidden: *fine for grilling*
- The ahead lines: "Trail end" counts toward the drawn start, and the next climb is the next rise in the walker's direction: *fine for grilling*
- The flag lives with the recording and never touches the stored trail (T-96's proposal): *fine for grilling*
- What the card shows the moment the flag flips (the two jumps the owner accepted for a long walk back): *fine for grilling*

