---
category: enhancement
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-12-08
from: T-132
blocked_by: [T-161]
---
# T-162: the pill's figures and the stats tiles are chosen per sport

Piece 7 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). 

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Pill**, **Sport**. ADR 0005 holds: a sport is settings, never a branch.

## Brief

**Summary:** the pill's figures and the Stats grid's tiles come from the features' figures, chosen per sport from the card's edit mode.

**Current behaviour:** the pill of a recording shows four fixed cells (time, distance, pace or speed, gain) from `recordingFigures`. A saved activity's and a trail's Stats grid show fixed tiles from `activityMetricTiles` and `trailMetricTiles`. The pill of a trail or a saved activity is a sentence.

**Desired behaviour:**

- A figure is a value with its unit that a feature declares: its label, its getter and its
  condition. Today's: time, distance, pace or speed (one figure, its mode per sport as T-131 built
  it), gain, loss. Each getter is one function for a recording in progress and a saved activity.
- **The pill** of a recording shows 1 to 4 figures, equal widths, chosen and ordered per sport.
  Default: today's four. The pill of a trail or a saved activity stays a sentence.
- **Stats** shows any number of figures as tiles, chosen and ordered per sport and per card.
  Defaults: today's tiles on the activity and trail cards; on the recording card Stats is hidden,
  since the pill carries the figures. A figure whose subject cannot have it is left out (a time on
  a trail).
- **Editing the tiles**: in the card's edit mode (T-161) the Stats row has a chevron that unfolds
  its tiles as an indented list, shown ones with an eye and a handle, hidden ones dimmed last. A
  tile's handle moves it among the tiles only. Grabbing the Stats row's own handle folds the tiles
  and moves the block. The list's order is the grid's reading order. With Stats as the head, the
  collapsed card shows its first row of tiles.
- **Editing the pill**: the recording card's edit mode has an "Edit pill" line, while recording or
  paused. It lists the chosen figures with a handle and a bin, the last one having no bin, then
  the other figures to add while fewer than four are chosen.
- A figure of a feature turned off leaves the pill and Stats. If that empties the pill, it shows
  time. A figure that needs a setting it lacks shows greyed in both lists with the reason, and a
  tap opens its feature's page.
- Long-press on a pill cell or a tile opens its feature's settings, as on a section.
- A getter that throws shows "–" in its cell and logs a `warn` line.

**Key interfaces:**
- `recordingFigures` and `RecordingFigures`: read the chosen figures of the session's sport
- `activityMetricTiles`, `trailMetricTiles`, `MetricsGrid`: tiles come from the figure list
- One getter input: the segments of `TrackPoint`, `movingDurationMs`'s timing and the sport
- `paceSpeedBySport` and its tap on the pill: unchanged

**Acceptance criteria:**
- [ ] Each of the five figures returns the same value for a recording's segments and for the activity saved from them
- [ ] With the defaults, the pill and the Stats grids show what they showed before this change
- [ ] A pill set to two figures for Running shows two equal cells on a run and four on a hike
- [ ] The pill never holds fewer than one or more than four figures
- [ ] Turning Elevation off removes gain and loss from the pill and Stats; a pill left empty shows time
- [ ] A time figure is not offered for a trail's Stats
- [ ] The stored choices hold nothing when they equal the defaults, and a failed hydration shows the defaults
- [ ] Device: "Edit pill" during a recording adds, removes and reorders figures, and the pill follows at once
- [ ] Device: the Stats row unfolds in edit mode, a tile dragged first shows first in the grid, and the block still moves as one
- [ ] **User:** four figures stay readable while walking

**Out of scope:**
- Kcal and the current split as figures: T-163, T-164
- The notification: T-165
- Units: T-19
