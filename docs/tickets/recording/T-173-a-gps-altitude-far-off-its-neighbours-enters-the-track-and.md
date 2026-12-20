---
category: bug
size: M
triage: needs-grilling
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

T-144 makes the moving time robust to such slopes by construction (slope bands over 150 m, read
from the trail's profile when one was followed); this Ticket removes the bad altitudes themselves.

## Source of the outliers (2026-12-10, fresh snapshot and `dumpsys location`)

- **They are the network location's altitude, passed on by the fused provider.** The recording
  task asks Google's fused provider (expo-location, `PRIORITY_HIGH_ACCURACY`). `dumpsys location`
  on the phone, same instant: the gps provider's fix holds `alt=610.1 vAcc=23.5`; the network
  provider's `alt=613.7999877929688 vAcc=1.16`; the fused fix handed to apps holds the GPS
  `hAcc=3.0` with the network's altitude and vAcc. The phone has no barometer, so a fused
  altitude comes from the GNSS or from the network (Wi-Fi and cell) model.
- **Their signature in stored tracks**: GNSS altitudes are doubles on a 0.1 m grid (`768.3`,
  `759.6999999999999`); network ones are float32 casts (`592.7999877929688`) or a value held
  identical over 3 to 49 fixes (`652`, `605.5`). The same values come back on different days
  (609.4 m on activities 90 and 105). Over the 18 recorded hikes: 2 119 fixes carry it, 176 of
  them over 30 m off the GNSS trend; of 11 627 GNSS fixes, 34 are, mostly right after a gap of
  minutes in the fixes (activity 95, up to +50 m). Near home a network altitude is mostly within a
  few metres; on the trail it can be 150 to 300 m off.
- **The positions stay good**: through a held run the fixes step 10 m apart like their
  neighbours, so the position gate cannot see it.
- **`altitudeAccuracy` cannot reject them**: the network altitude claims 1.16 m, better than the
  GNSS's 23.5 m. Expo exposes neither the provider nor the location's extras, so the adapter
  cannot tell the two sources apart without native code.
- Ruled out: an MSL/ellipsoid mix (the offset varies from 5 m to 300 m, and has both signs).

The existing shape is the position gate, `src/recording/fixGate.ts`: Jump, anchor, Candidate.

## A trail's own profile (folded in from T-189, 2026-12-20)

A bad altitude in an imported GPX reaches the moving time too. `cutStretches` takes the profile's altitude at
each stretch's end, smoothed over 50 m only, and Tobler's time is exponential in the grade. An outing is
guarded where it is measured (a median over 75 m either side, no stretch steeper than 40 %, `measureOuting`);
the estimate along a trail is not. Reproduced 2026-12-13 on a synthetic trail of 6 km, 3 km up then 3 km down
at 10 %, a point every 10 m, nothing learned: `trailAhead` from its start gives 86 min. With 10 points in a
row 170 m too low it gives 156 min at the median of the places they can fall, 262 min at the worst.

## Landed

On the owner's word, 2026-12-14:

- Both layers. At the source, a native part in `src/location/` keeps the network's altitude out
  of a fix. Downstream, an altitude rule in the elevation filter catches what still gets through,
  the GNSS's own jumps after a gap among them, and cleans the tracks already saved.

## Open decisions

- The source side: the altitude taken from the gps provider, or the fused fix kept and its
  altitude dropped when its extras name the network; a probe build logging the fused fix's
  extras beside the gps provider's altitude settles what the platform allows: *fine for grilling*
- The altitude rule: a grade or vertical-speed gate with an anchor and a return to the level, as
  Jump does for position, and how it avoids locking onto a bad first altitude: *fine for grilling*
- Whether it runs at recording (live pill and moving time) or at read time (old tracks too), and
  whether saved activities' stored gain is recomputed: *fine for grilling*
- A rejected altitude: the fix kept with `ele` null, or the altitude interpolated: *fine for grilling*
- Whether the altitude rule also runs on an imported trail's profile, as one rule with the recorded tracks, and whether the 75 m median and the 40 % limit of `measureOuting` then go: *fine for grilling*
