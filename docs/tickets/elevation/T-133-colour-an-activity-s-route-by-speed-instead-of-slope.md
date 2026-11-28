---
category: idea
size:
triage: needs-human
priority: later
origin: owner
filed: 2026-11-28
blocked_by: []
---
# T-133: colour an activity's route by speed instead of slope

Owner idea (brainstorm of 2026-11-25 to 2026-11-28, parked as T-132). The line of an activity on
the map is coloured by how fast it was walked, in place of how steep the ground is. It is a choice
between colourings (slope, speed), like the map style, not something switched on and off, which is
why it was kept out of T-132's features.

Speed needs times, so it applies to an activity and never to a trail.

Found by the scan of 2026-11-28:

- The place is already marked: `src/elevation/routeColouring.ts:7-8`, "future speed-colouring for
  activities branches HERE", and the elevation-final spec lists "Speed-colouring itself (only the
  seam that will receive it)" as out of scope.
- That spec ruled the branch inside `useRouteColouring` (`route.kind === 'activity'` → speed, else
  slope) with "No metric registry, no `colourBy` enum threading": a choice offered to the user is
  the enum it refused.
- The live-line-plain spec (2026-10-09, owner): "The live trail should not be colored while
  following a trail. Or ever." So this is for a displayed activity, never the line being recorded.
- `routeColouring.ts:9`: the bands arrive already derived "so the colours and the graph can never
  disagree". A map coloured by speed over a graph coloured by slope breaks that unless the graph
  follows.
- Neighbours: T-106 names the coloured layers `${tier}-slope-casing`; T-4 and T-107 shape the
  `useRouteDisplay` derivation a speed pass would extend; T-131 sets pace or speed per type.

## Waiting on

The owner's decision to do it: a parked idea.
