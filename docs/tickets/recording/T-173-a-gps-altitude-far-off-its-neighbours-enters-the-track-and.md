---
category: bug
size: S
triage: needs-investigation
priority: now
origin: owner
filed: 2026-12-10
from: T-144
blocked_by: []
---
# T-173: a GPS altitude far off its neighbours enters the track and wrecks the moving time and the gain

Owner, hike of 2026-12-09 along a trail of 5.4 km and 354 m of gain: at 3.3 km, mostly downhill
left, the card read "Trail end in 10 min (2.2 km)" (13 km/h on foot), and the pill already read
413 m of gain.

## Findings (2026-12-10, snapshot of the owner's database, the app's own code run on it)

- **The track holds altitude outliers.** Activity 105 (that hike): over about 10 fixes the raw
  altitude drops from 768 m to 592.8 m, stays at exactly 592.8, then returns to 781 m; again near
  4.6 km, alternating 607 / 745 / 607 / 741 fix to fix. The repeated exact value looks like an
  altitude from another source than the GPS fix, held.
- **The 150 m smoothing smears them into fake slopes.** `storedElevationSeries` turns each outlier
  into 10 m steps of 50 % to 100 % grade: 32 such steps on activity 105, 30 on activity 91.
- **Tobler's time explodes on them.** The formula is exponential in the grade: activity 105's 32
  steps (331 m) carry 9 600 s of Tobler time against 300 s walked; activity 91's 30 steps carry
  179 573 s. Track factors come out 0.046 (91) and 0.114 (90), where a sane hike is 0.8 to 1.
- **The personal factor hits its clamp.** History factor 0.63 (median of 0.046, 0.114, 0.63,
  0.80, 0.99), then the live factor of activity 105 drives the blend to 0.25 to 0.28 from 2 km on:
  the 0.25 floor is `factorOfFlatKmh(20)`. Hence 10 min for 2.2 km.
- **The gain is inflated too**: smoothed rise 499 m on activity 105, against 354 m on its trail.
- The location adapter (`expoLocation`) passes `coords.altitude` through and never reads
  `altitudeAccuracy`.

Still unknown: where the outlier altitudes come from (a fused fix without GPS altitude, a
provider switch, an MSL/ellipsoid mix), so which layer rejects them: the location adapter
(altitude dropped when unreliable), the elevation filter (an altitude outlier rule, as Jump is for
position), or both. Saved activities already hold such altitudes: a fix at read time cleans the
factor and the graph of old tracks; their stored gain stays as saved unless recomputed.

T-144 makes the moving time robust to such slopes by construction (slope bands over 150 m, read
from the trail's profile when one was followed); this Ticket removes the bad altitudes themselves.
