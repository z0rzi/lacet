---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-02
from: T-131
blocked_by: [T-131, T-132]
---
# T-144: the moving time is learned from the owner's own speed on each slope, per sport and per companion

The moving time (`GLOSSARY.md`) stops being one hiking formula scaled by one number. The app learns
**the owner's speed on each slope**, for each sport, and a **pace number per companion**, and
estimates from those. One mechanism for every sport: it is what gives a ride its moving time, which
T-131 leaves empty.

Why (owner, brainstorm of T-131, 2026-11-28 to 2026-12-01): the hiking formula is wrong in shape for
a ride and only roughly right for a run, and the owner often walks with people slower than them,
which bends what the app remembers of their own pace.

Found in the code (2026-12-02):

- The estimate is `toblerSeconds` times the Personal factor: the median over the 5 most recent
  saved activities of 2 km or more (`historyFactor`), the recording in progress blended in over its
  first 2 km (`personalFactor`). So an outing with a slow group already corrects its own estimate
  after 2 km: a companion's number matters before the start and over those first 2 km, and on a
  trail's card (T-31).
- The estimate reads the trail's profile smoothed over 50 m (`trailAhead`). The factor is measured
  on the recorded altitude, step by step (`measure` in the Personal factor).
- T-131 makes the factor per sport, with a starting factor for the on-foot sports and none for
  ride. This Ticket replaces that.

## Landed

Brainstorm of T-131, on the owner's word.

- One mechanism for every sport: start from the hiking formula times the sport's starting factor,
  and bend towards the owner's own speed on each slope as outings of that sport come in. A sport
  with no starting factor shows nothing until it has enough outings.
- The slope is read in coarse bands (steep up, gentle up, flat, gentle down, steep down) over long
  stretches of 100 to 200 m, never point by point: recorded altitude is noisy.
- When the outing followed a trail, the slope is read from the trail's profile, the one the
  estimate is applied to. Only an outing with no trail falls back on the recorded altitude.
- Map elevation data is not a prerequisite: it would tie the estimate to the map provider (T-141
  swaps it) and need the terrain offline.
- Company: each companion has one pace number, measured against the sport's formula, never against
  the owner, so the owner getting faster moves nobody else.
- A group goes at the pace of its slowest member. Everyone present on an outing was at least as
  fast as that outing: a person's number is the typical pace of their better recent outings, the
  owner's included. No outing has to be attributed to whoever set the pace, and a slow group outing
  cannot pull the owner's number down while a faster one exists.
- A companion never yet seen alone has a floor only: the floor is the first guess, and the estimate
  is shown as rough.
- A large group is one named companion ("Hiking club"), with its own number like a person.
- Company is chosen in T-131's start sheet, with the sport. It needs T-132's people field.
- The user is never asked whether an outing counts: filling in the company is the whole mechanism.

## Dropped

- Speed per slope per company: five bands, times each group, times each sport, leaves almost every
  cell empty.
- A companion's number relative to the owner: the owner's progress would move it.
- A hand-written formula per sport, a cycling one included: the ones known need the rider's weight
  and power.
- A "do not learn from this outing" tick on the save form: the user cannot see what it changes.

## Reservation

The company part is the most speculative: it earns its place only if the company is filled in
reliably. The owner's own curve can ship first and the companions' numbers right after.

## Open decisions

- Settled (owner, 2026-12-01): one learned mechanism for every sport; slope in coarse bands over long stretches, from the trail's profile when one was followed; one pace number per companion against the formula; the slowest member sets a group's pace; a large group is one companion.
- The bands' limits and the length of the stretches: *fine for grilling*
- How many outings a sport needs before its own curve counts, and how the formula fades out: *fine for grilling*
- What a ride shows before it has that many: *fine for grilling*
- The window of "recent" outings, which decides how fast the estimate follows an owner who slows down for good: *fine for grilling*
- How "the typical pace of the better outings" is computed, so one good day does not set it: *fine for grilling*
- Whether the recording in progress still blends in over its first 2 km, per band or as one factor: *fine for grilling*
- How a rough estimate is shown: *fine for grilling*
- Whether the owner's curve and the companions' numbers are one piece of work or two: *fine for grilling*
- Where the learned values are kept: computed from the saved activities each time, or stored: *fine for grilling*
- The glossary: what becomes of Personal factor, and the terms for the curve, a companion and their number: *fine for grilling*
- The rulings of `2026-11-09-walking-time-ahead-design` this revises (D86, D87, D90, D92): *fine for grilling*
