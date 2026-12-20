---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-20
blocked_by: [T-161]
---
# T-209: the card's graph shows pace or speed beside the elevation, each shown or hidden

Owner, 2026-12-20: "add pace/speed in the elevation graph (can be disabled in settings). Elevation graph
becomes just "graph" (or something else?) where pace and elevation can be shown or hidden. Pace/speed
follows per-sport setting."

Wanted:

- The graph on a card draws the pace or the speed along the route, beside the elevation.
- Each of the two can be shown or hidden, and the pace or speed can be turned off in Settings.
- Pace or speed is the sport's own choice, the one the pill already follows.
- The section stops being called "Elevation graph": "Graph", or a better name. The owner left the name open.

## What the code shows (2026-12-20, read, not run)

- **The graph belongs to the Elevation feature.** `src/features/elevation/elevation.ts` declares the section
  `elevation-graph` with the need `elevation`; T-161 names it "Elevation graph". With Elevation off, or on an outing
  with no altitude, the whole section is out, so a pace curve in it would go too.
- **The Pace feature** (`src/features/pace/pace.ts`) has a switch that is on at the start, but no field and no
  section, so `showsSwitch` keeps it off the Features page. A feature uses another's data or switch, never its
  folder (`docs/architecture/features.md`).
- **The choice per sport exists**: `paceSpeedBySport` and `paceSpeedModeOf` (`src/settings/preferencesStore.ts`).
  Only the pill reads it. A saved activity's Stats always say "Average pace" (`src/activities/format.ts`).
- **The graph is given no times.** It draws a `RouteDisplay`, whose samples hold a distance, an altitude and a
  position (`src/elevation/profile.ts`). A saved activity's and a recording's points have a time
  (`TrackPoint.t`).
- **A trail has no times**, so its card has no pace to draw.
- **A recording along a trail** plots the trail's profile with the walker's puck on it, not the walked track. A
  pace curve there would have to be placed along the trail.
- **A pace over a window exists**: `currentPace` (`src/recording/currentPace.ts`), the last 1 km, stops left
  out by `isMovingStep`. It gives the latest value only, not a series.
- The section's code `elevation-graph` is what a stored card layout holds once T-161 lands: a layout naming a
  code that no longer exists is read without it.

## Neighbours (scan of 2026-12-20)

- T-133 (parked idea): the route on the map coloured by speed. It notes that the map's colours and the graph's
  must not disagree.
- T-164: splits per kilometre, the other view of pace along an outing, also following the sport's choice.
- T-161, being built: the sections' names, their order, and the long-press that opens the Elevation page from
  the graph.
- T-125: the graph of a reversed trail.
- D11 of the hiking-ux spec (`docs/specs-archives/2026-11-06-hiking-ux-design.md`): "The graph is the trail and
  your position, not activity stats". This wish revises it.

**Triage, 2026-12-20.** The claims above hold on `master`, save two that are T-161's and not landed yet: the
section's name and the stored card layouts. Hence the wait on T-161. Nothing draws a pace or a speed along a
route today, and no other Ticket asks for it.

## Open decisions

- Settled (owner, 2026-12-20): wanted; the graph draws the pace or the speed beside the elevation, each shown or hidden, the pace or speed following the sport's choice and turned off in Settings.
- Whose section the graph is once it holds two features' curves, and what it shows with Elevation off or on an outing with no altitude: *worth more brainstorming*
- A recording along a trail, whose graph is the trail's profile: the pace placed along the trail, or no pace there: *worth more brainstorming*
- Where "shown or hidden" lives: the two features' switches alone, or a choice per card or per sport as well: *fine for grilling*
- How the pace series is computed (its window, stops, the gaps between segments) and whether it shares `currentPace`'s rule: *fine for grilling*
- How two curves share one plot of 62 dp: a second axis, the colours, what the scrub's tooltip says: *fine for grilling*
- The section's name, and what becomes of the stored code `elevation-graph`: *fine for grilling*
- Whether the graph's colours must agree with the route coloured by speed (T-133): *fine for grilling*
