---
category: bug
size: S
triage: rejected
priority: now
origin: agent
filed: 2026-12-13
from: personal-curve
blocked_by: []
---
# T-189: a bad altitude in a trail's own profile still blows up its moving time

Found by the whole-branch review of personal-curve (2026-12-13) and reproduced the same day.

What an outing is measured on is guarded against altitudes far off their neighbours: a median over
75 m either side, and no stretch steeper than 40 % (`src/movingTime/outingMeasure.ts`). The estimate
along a trail is not: `cutStretches` (`src/elevation/stretches.ts`) takes the profile's altitude at
each stretch's end, smoothed over 50 m only, and Tobler's time is exponential in the grade. The spec
asks for exactly this sum over the trail's profile, so it was left as it is. The step-by-step sum it
replaced had no guard either.

To reproduce: a synthetic trail of 6 km, 3 km up then 3 km down at 10 %, a point every 10 m, a hike
with nothing learned. `trailAhead` from its start gives 86 min. With 10 points in a row 170 m too low,
it gives 156 min at the median of the places they can fall, and 262 min at the worst (from 80 m).

It reaches the walker through an imported GPX recorded by a phone that had such altitudes. An outing
along that trail is measured on the same profile, where the 40 % limit leaves the bad stretches out.

Related: T-173 (the same outliers in a recorded track, and its stored gain). One outlier rule in the
elevation layer could serve both.

## Rejected

Folded into T-173 (owner, 2026-12-20): one outlier rule in the elevation layer is to serve recorded tracks and a trail's own profile; T-173 carries the figures.
