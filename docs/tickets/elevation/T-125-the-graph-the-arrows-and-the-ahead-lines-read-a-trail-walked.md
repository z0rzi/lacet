---
category: bug
size: M
triage: needs-grilling
priority: now
origin: owner
filed: 2026-11-25
from: T-97
blocked_by: [T-97]
---
# T-125: asked before a trail is reversed, the graph, the arrows and the ahead lines then read it the way it is walked

Split from T-97 (owner, 2026-11-24). T-97's matcher decides, per the owner's rulings of 2026-11-10,
when a hike is walked against the trail on ground covered once ("the trail reversed", T-96's rule),
and signals it; it never reverses the trail by itself (owner, 2026-11-25): **the walker is always
asked first**. This Ticket is that question, and what reads the reversed flag once they confirm: the elevation
graph, the direction arrows on the map, and the open card's ahead lines (`trailAhead`, which counts
toward the trail's own end, `leftMeters: profile.totalDistance - at`).

Proposed in T-96, not ruled: the flag is per recording, and the stored trail is not touched.

Overlap: T-98 (parked idea, the distance left on a loop started away from its drawn start) changes
what the same ahead lines count toward on a loop; a design here should leave it reachable.

**Note, 2026-11-28** (scan for T-132). T-132 (features) would later move the ahead lines (trail end, next climb) into its list as features; what they read on a reversed trail is decided here and is kept.

## Open decisions

- Settled (owner, 2026-11-25): the trail is never reversed without the walker's yes.
- How the walker is asked: a prompt on the recording card, a toast with an action, the recording notification when the screen is off, or several: *fine for grilling*
- What "no" does: not asked again for this recording, or asked again after another flip distance: *fine for grilling*
- What the puck and the ahead lines show while the question waits: *fine for grilling*
- The elevation graph on a reversed trail: the profile mirrored so the walker moves left to right, or drawn as is with the puck running right to left: *fine for grilling*
- The direction arrows on a reversed trail: flipped for this recording, or hidden: *fine for grilling*
- The ahead lines: "Trail end" counts toward the drawn start, and the next climb is the next rise in the walker's direction: *fine for grilling*
- The flag lives with the recording and never touches the stored trail (T-96's proposal): *fine for grilling*
- What the card shows the moment the flag flips (the two jumps the owner accepted for a long walk back): *fine for grilling*

