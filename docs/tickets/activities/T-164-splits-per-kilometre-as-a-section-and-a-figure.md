---
category: enhancement
size: M
triage: ready-to-implement
priority: later
origin: owner
filed: 2026-12-08
from: T-132
blocked_by: [T-162]
---
# T-164: splits per kilometre, as a section and a figure

Piece 9 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). 

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Pill**, **Sport**. ADR 0005 holds: a sport is settings, never a branch.

## Brief

**Summary:** splits per kilometre, as a section of the recording and activity cards and as a "current split" figure.

**Current behaviour:** the only pace is the rolling one of the pill (`currentPace`) and the average on a saved activity.

**Desired behaviour:**

- **Splits**, a feature on at the start. A split is one kilometre of the track, automatic; no
  split per mile or by time. Distance is not measured across two segments, as everywhere.
- The section is a table: the kilometre's number, its moving time, its pace or speed following the
  sport's mode, its gain. A last part-kilometre has its own row, marked as partial. With less than
  one kilometre the section shows its empty state.
- Shown by default on the recording and activity cards; never listed on a trail's card, which has
  no times.
- It can be the head: collapsed it shows the last 3 kilometres, the one in progress first while
  recording; open it shows them all.
- **Current split**, a figure: the moving time spent on the kilometre in progress. Offered for the
  pill; not placed by default.
- One function computes the splits for a recording in progress and a saved activity.

**Key interfaces:**
- The section and figure lists of T-160 and T-162: one entry each, the section the first head that crops
- `metricsForSegments`, `movingDurationMs`: the splits agree with them on distance and time

**Acceptance criteria:**
- [ ] A 3.4 km track gives three full rows and one partial row of 0.4 km
- [ ] The rows' times add up to the activity's moving time, and a pause inside a kilometre is not counted
- [ ] A kilometre that spans two segments counts each segment's own distance and nothing between them
- [ ] The pace column shows speed for a sport whose mode is speed
- [ ] Under 1 km the section shows its empty state and keeps its place
- [ ] As head, it renders 3 rows at a fixed height, the kilometre in progress first during a recording
- [ ] The current split resets to zero as a kilometre completes
- [ ] Device: during a faked walk the table gains a row per kilometre, and the saved activity shows the same rows

**Out of scope:**
- Splits per mile or by time; laps marked by hand
- The route coloured by speed: T-133
