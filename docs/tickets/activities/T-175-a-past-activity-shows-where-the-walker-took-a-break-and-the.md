---
category: idea
size:
triage: needs-grilling
priority: later
origin: owner
filed: 2026-12-10
blocked_by: []
---
# T-175: a past activity shows where the walker took a break, and the walking-around during one can be cut

Owner idea (2026-12-10), to brainstorm: when a saved activity is shown on the map, a pause circle
marks each place the walker stopped for a break.

Folded in from T-34 (owner, 2026-12-10): on the save form, ask whether to keep the walking-around
during detected pauses or remove it. Both rest on one rule for what a break is: one shows breaks,
the other cuts them.

What exists today, read from the code:

- A **manual pause** of the recording ends a Segment (`GLOSSARY.md`): resume opens the next one, and
  nothing is measured across two segments. A saved activity keeps its segments
  (`ActivityGeometry.segments`), each point with its time (`TrackPoint.t`).
- The **moving-step rule** (`isMovingStep`, in the recording module) counts a step slower than
  0.5 km/h as a stop; the personal factor and current pace use it. Nothing groups such steps into a
  break.
- The glossary's **Moving time** says "breaks excluded", but no term defines a break.
- The activity's route is drawn by the route overlay through the map port; a point layer for the
  circles would be a new descriptor on that port, never a Mapbox literal (`src/architecture/seams.ts`).

Neighbours, from T-34's notes and the scan of 2026-12-10:

- The save form is a list of fields since T-132: a question about breaks on save is one of them,
  never added another way.
- T-145 (trim a saved activity) drops points from a saved track and recomputes its stats: cutting
  the walking-around of a break is the same write and reuses it (owner's ruling of 2026-12-02,
  separate Tickets, no order).
- T-163 (kcal) and T-164 (splits) count no paused time: they read the manual pause today.

## Open decisions

- What counts as a break: a manual pause (the gap between two segments), a stop found in the track (how slow, for how long, within how far a drift), or both: *worth more brainstorming*
- Whether a break becomes a glossary term that Moving time, splits and kcal all read: *worth more brainstorming*
- What the map shows for a break (a circle where, sized or labelled by its length) and when: a saved activity only, or during a recording too: *worth more brainstorming*
- Whether the cut of the walking-around is asked on the save form, offered later on the saved activity, or both: *worth more brainstorming*
