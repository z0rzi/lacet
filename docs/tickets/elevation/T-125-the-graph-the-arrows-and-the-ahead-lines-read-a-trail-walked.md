---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-11-25
from: T-97
blocked_by: [T-97, T-143]
---
# T-125: a "Reverse trail" action reverses the followed trail for this activity, and the graph, the arrows and the ahead lines read it the way it is walked

Split from T-97 (owner, 2026-11-24). It was first the question put to the walker once T-97's
matcher detected a trail walked backwards on ground covered once (T-96's rule, folded into T-97),
and what reads the reversed flag once they confirmed.

## Ruling (owner, 2026-12-02)

No detection. The walker notices for themself that they are walking the trail backwards. The
trail's action menu gains an action that reverses the trail. It never reverses the stored trail,
only the trail for this activity. This replaces the question of 2026-11-25 and the open decisions
about asking (how, what "no" does, what shows while the question waits, the moment the flag
flips). T-97 loses the detection that fed this Ticket.

The menu is not on the recording card today: T-143 puts it there, so this Ticket waits on it.

What reads the reversed trail: the elevation graph, the direction arrows on the map, and the open
card's ahead lines (`trailAhead`, which counts toward the trail's own end,
`leftMeters: profile.totalDistance - at`, `src/elevation/trailAhead.ts`).

Found in the code: a recording survives process death (spec
`2026-11-14-recording-survives-process-death-design`), so a reversal made during a recording has
to be kept with the recording session in the database, not only in memory.

Overlap: T-98 (parked idea, the distance left on a loop started away from its drawn start) changes
what the same ahead lines count toward on a loop; a design here should leave it reachable.

**Note, 2026-11-28** (scan for T-132). T-132 (features) would later move the ahead lines (trail end, next climb) into its list as features; what they read on a reversed trail is decided here and is kept.

**Triage, 2026-12-10.** T-144 also rewrites `trailAhead` (Personal curve and Form in place of one factor).

## Open decisions

- Settled (owner, 2026-12-02): no detection; the walker reverses the trail from its action menu; the reversal belongs to this activity and never touches the stored trail.
- How the reversal reaches the matcher: the trail's geometry reversed before matching, which today's `stepAlongTrail` handles as it is, or T-97's reversed flag (`length − s`); the first lets this Ticket stop waiting on T-97: *fine for grilling*
- When the action is offered: only while recording, or also on a trail's card before the start, applying to the next recording: *fine for grilling*
- The action's label and how it is undone: "Reverse trail" toggling to "Walk trail as drawn", or another wording: *fine for grilling*
- What the saved activity keeps: its card read with the trail reversed when opened later, or the reversal dropped at save: *fine for grilling*
- The elevation graph on a reversed trail: the profile mirrored so the walker moves left to right, or drawn as is with the puck running right to left: *fine for grilling*
- The direction arrows on a reversed trail: flipped for this recording, or hidden: *fine for grilling*
- The ahead lines: "Trail end" counts toward the drawn start, and the next climb is the next rise in the walker's direction: *fine for grilling*
