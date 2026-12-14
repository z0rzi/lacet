---
date: 2026-12-13
closes: [T-144]
---
# The moving time is learned from the walker's own speed on each slope, per sport

Terms are the glossary's: **Moving time**, **Slope band**, **Personal curve**, **Form**, **Rough
time**, **Sport**, **Climb**, **Segment**, **Point**, **Card**. **Whole factor** is this spec's word
for an outing's moving time over its formula time, all bands together. From the brainstorm of T-131
(2026-11-28 to 2026-12-01) and the grilling of T-144 (2026-12-10).

## Problem Statement

While recording along a trail, the card gives the moving time to the trail's end and to the next
climb. That time is one hiking formula scaled by one number, and it is wrong in three ways.

- The walker is faster than the formula uphill and about on it on the flat and downhill. One number
  over-corrects the descents: at the summit, the time left is too short.
- The formula describes walking, so a ride gets no moving time at all.
- The number is measured step by step on recorded altitude. A few altitudes far off their
  neighbours turn into slopes of 50 % to 100 %, where the formula's time explodes. On the hike of
  2026-12-09 the card read "10 min for 2.2 km" (T-173).

A slow outing with a group also drags the number down for the outings after it.

## Solution

The app learns the walker's Personal curve: for each sport, how much slower or faster than the
formula they go in each of five Slope bands. It learns it from the better half of their recent
outings of that sport, and estimates every moving time from it. During an outing, the Form bends the
whole curve by how the walker is doing today, coming in over the first 2 km.

The same mechanism serves every sport. A ride has no moving time until one ride is saved, then it
has one. While fewer than three outings stand behind a sport's curve, its times are Rough times,
written with a `~`: "Trail end in ~2 h 10 (12.4 km)".

Slopes are read over stretches of about 150 m, from the trail's profile where the outing was on its
trail, so a bad altitude no longer moves the estimate.

## User Stories

1. As a hiker at a summit, I want the time left to be the time the descent takes me, so that I can
   plan the end of the day.
2. As a hiker faster than the formula uphill, I want my climbs estimated at my climbing speed, so
   that I reach the top when the card said.
3. As a hiker on the formula downhill, I want my descents left at the formula's time, so that my
   climbing speed does not shorten them.
4. As a hiker, I want steep and gentle slopes learned apart, so that a steep descent I take slowly
   does not slow the gentle ones.
5. As a runner, I want my times learned from my runs alone, so that my hikes do not slow them.
6. As a trail runner, I want a curve of my own for trail running, so that road runs do not skew it.
7. As a rider, I want a moving time from my first saved ride on, so that the card tells me more than
   distances.
8. As a rider with no ride saved, I want distances only, so that I am not given a walker's time.
9. As a rider, I want my descents and climbs learned apart, so that a fast descent does not promise
   a fast climb.
10. As a walker new to a sport, I want a `~` before its times, so that I know they are a guess.
11. As a walker, I want the `~` gone once three outings stand behind the time, so that I know I can
    rely on it.
12. As a hiker with no outing saved, I want a time from the formula, marked rough, so that the card
    is useful on the first day.
13. As a hiker who sometimes walks with slower people, I want those outings not to slow my estimate
    while I have faster ones, so that my time alone stays mine.
14. As a walker, I want never to be asked whether an outing counts, so that saving stays quick.
15. As a walker getting fitter, I want the last six months to count and older outings to fade, so
    that the estimate follows me.
16. As a walker who goes out rarely, I want my last five outings to count whatever their age, so that
    a quiet winter does not erase what was learned.
17. As a hiker having a slow day, I want the times to follow today's pace after a while, so that they
    stay true.
18. As a hiker, I want today's pace to come in gradually over the first 2 km, so that the times do
    not jump.
19. As a hiker who stops for lunch, I want the stop left out, so that it does not make me look slow.
20. As a hiker following a trail, I want my speed on a slope read from the trail's profile, so that
    GPS altitude noise does not distort it.
21. As a hiker who leaves the trail for a while, I want that part read from my recorded altitude, so
    that it still counts.
22. As a hiker who walked a trail backwards, I want its climbs learned as the descents they were to
    me, so that the curve is not turned upside down.
23. As a hiker with a wrong altitude in a track, I want the estimate to hold, so that I never again
    read 10 minutes for 2.2 km.
24. As a walker who changes the sport of a running recording, I want the times to follow the new
    sport's curve, so that a wrong first choice costs nothing.
25. As a walker who deletes an outing, I want the times to stop counting it at once, so that I need
    not restart the app.
26. As a walker who saves an outing, I want the next recording to count it, so that it learns from
    each one.
27. As a hiker whose history cannot be read, I want times all the same, so that one failure does not
    blank the card.
28. As a walker opening the card, I want it to stay responsive while my outings are read, so that
    learning never gets in the way.
29. As the owner, I want nothing new stored, so that the rule can be improved later and every past
    outing is read the new way.
30. As the owner, I want the curve readable outside a recording, so that the trail card can give a
    trail's time (T-31).
31. As the owner, I want the debug log to say what a curve was learned from, so that an absurd time
    reported from the field can be explained without a copy of the database.

## Implementation Decisions

### The ground

- **Stretches.** Ground is cut into stretches of 150 m from the start of each continuous run. A
  remainder under 75 m joins the stretch before it; a longer one is a stretch of its own. Nothing
  crosses a gap between Segments. Learning and estimating use this one cutter.
- **Slope bands.** A stretch's band comes from its mean grade, the rise between its two ends over its
  length: steep down (below −12 %), gentle down (−12 % to under −4 %), flat (−4 % to +4 %), gentle up
  (over +4 % to +12 %), steep up (over +12 %). The limits are the slope colours' and are named once,
  read by both.
- **Formula time.** Tobler's time at the stretch's mean grade, times the sport's starting factor when
  it has one, Tobler alone otherwise. The formula keeps its shape inside a band; a band only learns a
  multiplier on it, never a raw speed.

### Measuring an outing

- **What is walked.** Only moving steps count, by the rule current pace and the Personal factor
  already share. A stop is in neither time.
- **Where the altitude comes from.** A Point within the trail matcher's radius of the linked trail
  takes the trail's altitude at its matched place, from the profile smoothed over the 50 m the ahead
  lines already use. Any other Point takes its recorded altitude. The rise is between two altitudes,
  so the direction of the walk is right by itself, a trail walked backwards included, and a match on
  the wrong pass of a trail covered twice changes nothing: both passes are at the same height.
- **One source per stretch.** A change of source starts a new run, since the trail's altitude and the
  phone's can differ by tens of metres. A run under 75 m is left out.
- **Recorded altitude is read robustly.** At a stretch's end it is the median of the recorded
  altitudes within 75 m of ground on either side, and a measured stretch steeper than 40 % either way
  is not believed: it counts in neither time. An average would spread an outlier over its neighbours,
  which is what broke the factor.
- **An outing's measure** is, per band, its moving time, its formula time and its distance.

### The Personal curve

- **The window.** The saved activities of the sport of 2 km or more, from the last 6 months (183
  days), at most the 20 most recent. With fewer than 5 inside, the 5 most recent whatever their age.
- **Qualifying.** An outing of the window qualifies when at least 2 km of it could be measured, as
  for the Personal factor today.
- **The better outings.** The qualifying outings are ranked by whole factor and the faster half
  counts, rounded down and at least one: 1 of 2, 1 of 3, 2 of 4, 2 of 5. A slow outing is never itself
  counted while a faster one exists. It can raise the size of the half by one, which lets in the next
  fastest.
- **The multipliers.** The counted outings are pooled per band: their moving time over their formula
  time. A band with under 500 m pooled takes the whole factor of the pool.
- **With no qualifying outing**, a sport with a starting factor has a curve of 1 in every band, which
  is its starting factor alone. A sport with none (ride) has no curve.
- **Rough.** A curve knows how many outings qualified. Under 3, every moving time read from it is a
  Rough time, whatever the sport. A curve not read yet, or whose first read failed, has none behind
  it, so it is rough too.
- **No sport is compared to a literal** (ADR 0005): a ride is only a sport with no starting factor.

### The Form

- The moving time of the outing in progress over the curve's prediction for the ground it measured,
  by the same measure as a saved outing, with the trail being followed as its trail. It is blended in
  from 1 over the first 2 km measured: form = (1 − w) + w · ratio, w = min(1, measured / 2 km).
- It is one number for the whole curve, clamped to 0.5 to 2. The curve itself is not clamped: the old
  floor of 20 km/h on the flat would cut a ride short, and the bands and the 40 % rule do its job.
- A change of sport reads the new sport's curve, and the Form is measured against that curve over the
  whole outing. A sport with no curve has no Form and no time.
- A new batch of Points does not match the whole recording against the trail again: the earlier
  matches are kept, as the graph's puck keeps its own.

### The estimate

- The moving time over a part of a trail is the sum, over the stretches it covers, of the formula
  time of the covered length, times the stretch's band multiplier, times the Form.
- The ahead calculation takes the curve and the Form in place of one factor, and returns whether its
  times are rough. Its stretches are cut once per route display, with the smoothing and the climbs it
  already keeps. The climb rule is unchanged.

### The reader

- **A module of its own, outside recording**, holds the curve, the measure, the Form and a store of
  curves per sport. Recording reads it now; the trail card will (T-31). The recording store loses its
  history factor and its read, and the Personal factor module is deleted.
- **Read when asked.** A sport's curve is read the first time something shows it and kept in memory.
  A recording running in the background with no screen reads nothing.
- **Follows the activities.** Any change the activities store publishes (a save, a delete, an edit, a
  trail's delete) makes the curves stale: those on screen are read again at once, the others when next
  asked. The curve held stays in use until the new one is ready. A read overtaken by a later one is
  dropped.
- **Off the interface's way.** Outings are read and measured one at a time with a frame between two,
  as the overview backfill does. No new repository method; nothing is persisted.
- **The debug log.** Each read writes an `info` line in the `recording` area: the sport, how many
  outings qualified and counted, the whole factor, the multipliers and the duration. A failed read
  writes a `warn` line with the error's class. Neither holds a coordinate, a name or a date.

### The text

- A Rough time is the duration format with `~` before it, in each place a moving time shows: "Trail
  end in ~2 h 10 (12.4 km)", "Next climb in ~12 min (1.2 km) · 340 m to climb", "Climbing · ~10 min to
  the top (230 m up)". Distances and heights never carry it.

### Rulings revised

Of the walking-time-ahead spec (2026-11-09):

- **D86**: the time is no longer summed step by step; it is read per stretch, on its mean grade. The
  50 m smoothing of the trail's profile stays.
- **D87** and **D90**: the single factor, the median of the 5 most recent and the blend of two factors
  give way to the curve, its window and the Form. The moving-step rule, the 2 km and "nothing new is
  stored" stay.
- **D92**: the recording store no longer loads the history; the curve's own store does.

Of the activity-sport spec (2026-12-02): the fast limit of the clamp goes, and a sport with no
starting factor has a moving time from its first qualifying outing.

## Testing Decisions

A good test gives outings and a trail and reads a time, a `~` or a log line. It never checks how the
ground was cut or which outings were picked by looking inside. Tracks and profiles are synthetic, and
tests hold no real coordinate. The three seams were agreed with the owner.

- **The estimator** (pure, new; replaces the Personal factor's tests). Saved outings and a trail in,
  moving times out, through the ahead calculation. Cases: an outing at the formula's speed leaves the
  formula's time; each side of the ±4 % and ±12 % limits; faster uphill only leaves the descent at
  the formula's time; a thin band takes the whole factor; a slow outing added to four faster ones
  changes nothing; a stop, a gap between Segments and steps with no altitude are left out; on the
  trail, the trail's profile decides, off it the recorded altitude; a trail walked backwards; 150 m
  altitude outliers over a few fixes keep the whole factor within 15 %; the Form at 0, 1 and 2 km and
  at its clamp; no curve gives no time. Prior art: the Personal factor's and the ahead calculation's
  tests.
- **The curve store** (new; takes over the recording store's history tests). Over mocked
  repositories: the 6-month window, its cap of 20 and its floor of 5; one sport never reads another's
  outings; readable with no recording; read again after a save, a delete and a trail's delete; a late
  read dropped; a failed read's `warn` line, its fallback and the next attempt. Prior art: the
  recording store's history tests, the companions store's tests.
- **The ahead lines' format** (existing). Each wording with and without `~`, and distances alone with
  no curve.

Checks an agent runs on the phone, in the final check: the ride with no time, then `~`, then none
again after a delete; the `~` agreeing with the logged count; the read's duration on the owner's data.

Checks only the owner can do: on a hike with a climb then a descent, the time left at the summit is
close to the time the descent takes; opening the card feels as quick as before.

## Existing shape

- **The Personal factor** is the first instance and is replaced, not joined: measure, choice of
  outings, blend. Nothing of it stays beside the curve.
- **The companions store** is the first store that follows the activities store's version. The curve
  store subscribes the same way and drops late reads with the same latest-wins helper.
- **The overview backfill** is the first long pass over saved tracks with a frame between rows; the
  curve's read reuses its helper.
- **The slope colours** already hold five grades with limits at 4 % and 12 %. They are another
  division (no steep descent, a band over 40 %), so the bands are not shared; the limits are.
- **The trail matcher** that places the graph's puck matches an outing to its trail. It is reused as
  it is, with its radius.
- **The moving-step rule** is already shared by two readers and moves with the measure out of
  recording.
- **The duration format** is unchanged; the `~` is put on by the ahead lines' one moving-time
  formatter, where T-31 will find it.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| No outing of the sport qualifies | Times from the starting factor, with `~`; a ride shows distances only | Outings as they are saved |
| The curve is still being read | As above for those moments, then the curve | Automatic |
| The first read fails | As above, and a `warn` line | Read again when next asked or when the activities change |
| A later read fails | The curve held stays in use, and a `warn` line | The same |
| The linked trail was deleted or has no profile | That outing is measured on its recorded altitude | — |
| An outing holds no usable altitude | It does not qualify | — |
| Altitudes far off their neighbours | Outvoted by the median or left out with their stretch | T-173 removes them at the source |
| A very slow or fast day, a GPS glitch | The Form stays within 0.5 to 2 | The ground walked after it |
| A long stop | The times stay where they were | They resume with the walk |
| Off the trail during the recording | "Not on the trail", as today; the ground still feeds the Form | Back on the trail |
| The sport changes during a read | The late read is kept for its own sport and never shown for the new one | — |
| The network drops, a permission is refused | Nothing: the curve uses neither | — |
| An empty or one-point track or profile | No measure and zero time, never a throw | — |

## Out of Scope

- Companions and company (T-174).
- Removing altitude outliers from the recorded track and the stored gain (T-173).
- The trail card's moving time, and telling the walker they are faster or slower than usual (T-31).
- Reading a trail in the walker's direction in the ahead lines (T-125): they still count toward the
  trail's own end.
- Map elevation data as a source of slope: it would tie the estimate to the map provider.
- Asking whether an outing counts.

## Further Notes

- Outings are ranked across different terrain by one whole factor. A hilly outing and a flat one
  compare only roughly; accepted in the grilling.
- The 500 m a band needs, the 40 % limit, the median and the Form's clamp are this spec's calls, not
  the grilling's. They are constants, to be changed if the field says so.
- The glossary already holds every term.
