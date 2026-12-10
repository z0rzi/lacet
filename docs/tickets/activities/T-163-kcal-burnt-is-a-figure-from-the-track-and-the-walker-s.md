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
# T-163: kcal burnt is a figure, from the track and the walker's weight

Piece 8 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). It takes T-32's content.

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Pill**, **Sport**. ADR 0005 holds: a sport is settings, never a branch.

**Triage, 2026-12-10.** T-173: altitude outliers in recorded tracks inflate slopes, so a slope-based kcal reads them too.

## Brief

**Summary:** kcal burnt is a figure, computed from the track and the walker's weight, with its own page for weight, sex and age.

**Current behaviour:** nothing computes energy.

**Desired behaviour:**

- **Kcal**, a feature off at the start, with one figure. It is computed step by step along the
  track from the speed and the slope of each step: on foot with the ACSM walking or running
  equation, chosen by the step's speed, never by the sport; on a bike from a table of MET by speed
  that the sport's entry in the list of sports carries as a value (ADR 0005). Weight scales the
  result; sex and age correct the resting rate (Harris-Benedict). Paused time and the gaps between
  segments burn nothing.
- The same function gives the live value of a recording and the value of a saved activity.
- Its page, opened from the Features page: weight, sex, age, persisted. With no weight the figure
  is offered greyed in the pill's and the Stats' lists, with "Set your weight", and a tap opens
  this page; where it was already placed it shows "–".
- Defaults once on: a tile in the activity card's Stats, not in the pill. It may be put in the
  pill like any figure.

**Key interfaces:**
- The figure list of T-162: one entry more, the first with a setting it needs
- The sport list: an energy model per sport, read as a value
- `preferencesStore`: weight, sex, age

**Acceptance criteria:**
- [ ] For a 70 kg walker, one hour on the flat at 5 km/h gives the kcal of the ACSM walking equation, within 1%
- [ ] The same distance with 300 m of climb gives more; a step faster than the walk-run threshold uses the running equation
- [ ] A ride reads the sport's MET table; no code outside the sport module compares a sport's code (the gate is green)
- [ ] Paused time adds nothing
- [ ] A recording's live kcal equals the saved activity's kcal for the same points
- [ ] With no weight, kcal is greyed in the lists and shows "–" where placed
- [ ] Weight, sex and age survive a restart
- [ ] Device: with Kcal on and a weight set, a saved activity shows a kcal tile; added to the pill, it counts up during a recording

**Out of scope:**
- A heart-rate sensor
- Kcal stored on the activity: it is computed on read
