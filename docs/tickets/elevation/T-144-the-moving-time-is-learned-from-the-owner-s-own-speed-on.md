---
category: enhancement
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-12-02
from: T-131
blocked_by: []
---
# T-144: the moving time is learned from the owner's own speed on each slope, per sport

The moving time (`GLOSSARY.md`) stops being one hiking formula scaled by one number. The app learns
the walker's **Personal curve**: how much slower or faster than the formula they go in each
**Slope band**, for each sport, and estimates from it. One mechanism for every sport: it is what
gives a ride its moving time, which T-131 left empty. The companions part is T-174.

Why (owner, brainstorm of T-131, 2026-11-28 to 2026-12-01): the hiking formula is wrong in shape for
a ride and only roughly right for a run; the owner is faster than the formula uphill and about on
it on the flat and downhill, so one number over-corrects the descents.

Found in the code (2026-12-02):

- The estimate is `toblerSeconds` times the Personal factor: the median over the 5 most recent
  saved activities of 2 km or more (`historyFactor`), the recording in progress blended in over its
  first 2 km (`personalFactor`).
- The estimate reads the trail's profile smoothed over 50 m (`trailAhead`). The factor is measured
  on the recorded altitude, step by step (`measure` in the Personal factor).
- T-131 made the factor per sport, with a starting factor for the on-foot sports and none for
  ride. This Ticket replaces that.

Found on the owner's phone (2026-12-10, T-173): recorded altitude carries outliers that the
step-by-step measure turns into 50 % to 100 % grades, where Tobler's exponential time explodes;
two of the five history tracks gave factors of 0.05 and 0.11, and the hike of 2026-12-09 read
"10 min for 2.2 km". The bands read over 150 m stretches, from the trail's profile when one was
followed, are what keeps this Ticket's estimate robust to them.

## Landed

Brainstorm of T-131, on the owner's word.

- One mechanism for every sport: start from the hiking formula times the sport's starting factor,
  and bend towards the owner's own speed on each slope as outings of that sport come in. A sport
  with no starting factor shows nothing until it has an outing.
- The slope is read in coarse bands over long stretches, never point by point: recorded altitude
  is noisy.
- When the outing followed a trail, the slope is read from the trail's profile, the one the
  estimate is applied to. Only an outing with no trail falls back on the recorded altitude.
- Map elevation data is not a prerequisite: it would tie the estimate to the map provider (T-141
  swaps it) and need the terrain offline.
- A slow group outing cannot pull the owner's curve down while a faster one exists: the curve is
  learned from the better recent outings.
- The user is never asked whether an outing counts.

Grilling, 2026-12-10, on the owner's word:

- Two pieces: this curve first, the companions after it (T-174).
- The window is time: the outings of the sport in the last 6 months; with fewer than 5 inside,
  the last 5 whatever their age.
- A ride shows a moving time from its first qualifying outing, rough until its third.
- A rough time is written `~2 h 10`.
- The glossary terms: Slope band, Personal curve, Form, Rough time; Personal factor is gone.

Agent's calls the owner accepted:

- A band learns a multiplier on the formula (the walker's time over the formula's time in that
  band), never a raw speed: the formula keeps the shape inside a band, and corrects a ride band by
  band.
- Five bands, limits at ±4 % and ±12 % (the slope colours' and the climb rule's): steep down,
  gentle down, flat, gentle up, steep up. A stretch is about 150 m; learning and estimating cut
  the ground the same way.
- Of the outings in the window, the faster half by whole factor counts, its time pooled per band.
- Values are computed from the saved tracks, kept in memory per sport, recomputed when the
  activities change; nothing new is stored. The reading leaves the recording store so the trail
  card (T-31) can read it.
- The outing in progress bends the whole curve by one number, its Form (its time over the curve's
  prediction for the ground walked), blended in over its first 2 km as today.
- Rough applies to every sport: under 3 qualifying outings of a sport, its time is rough.

Agent's calls, logged:

- Outings are ranked faster by their whole factor within one sport; terrain mix skews it mildly.
- The formula's time is read on each stretch's mean grade, learning and estimating alike.
- A band with too little data falls back to the sport's whole factor, which falls back to the
  starting factor.
- At most the 20 most recent outings inside the window are read.
- An outing in progress along a trail reads its slope from the trail's profile at the puck's
  place, as the history does.
- The spec states which rulings of `2026-11-09-walking-time-ahead-design` it revises (D86, D87,
  D90, D92).

## Dropped

- Speed per slope per company: five bands, times each group, times each sport, leaves almost every
  cell empty.
- A hand-written formula per sport, a cycling one included: the ones known need the rider's weight
  and power.
- A "do not learn from this outing" tick on the save form: the user cannot see what it changes.
- A raw speed per band: two slopes in one band would get one speed.

## Brief

**Summary:** the moving time is estimated from the walker's Personal curve for the sport, a
multiplier on the hiking formula per Slope band, learned from their better recent outings, and
bent by the outing's Form.

**Current behaviour:** the moving time is Tobler's time on the trail's 50 m-smoothed profile times
one Personal factor: the median of the 5 most recent saved activities of the sport of 2 km or more,
each measured step by step on recorded altitude, blended with the live track over its first 2 km
and clamped. A sport with no starting factor (ride) shows no moving time. A few altitude outliers
in a history track drive the factor to its clamp (T-173's findings).

**Desired behaviour:**

- The ground is cut into stretches of about 150 m; each stretch's mean grade puts it in one of five
  Slope bands (below −12 %, −12 to −4 %, −4 to +4 %, +4 to +12 %, above +12 %) and gives its
  formula time (Tobler at that grade, times the sport's starting factor when it has one, else
  Tobler alone).
- A saved outing is measured per band: moving time and formula time. Its slope comes from its
  linked trail's profile where the track is on the trail, from its recorded altitude elsewhere.
- The Personal curve of a sport: the sport's outings of 2 km or more in the last 6 months, at most
  the 20 most recent; with fewer than 5 inside, the 5 most recent whatever their age. Of those,
  the faster half by whole factor (at least one), pooled: per band, their moving time over their
  formula time. A band with too little measured distance falls back to the sport's whole factor;
  a sport with no qualifying outing has its starting factor alone, and with none (ride) no curve.
- The estimate of a stretch of trail is the sum of its stretches' formula times, each times its
  band's multiplier, times the Form.
- The Form: the outing in progress's moving time over the curve's prediction for the ground
  walked so far, blended in from 1 over its first 2 km of measured ground. A change of sport
  reads the curve of the new sport.
- A sport with fewer than 3 qualifying outings has a Rough time: every moving time it shows is
  written with a leading `~` (`~2 h 10`). A sport with no curve shows distances only, as today.
- The curve is computed from the saved tracks, held in memory per sport, recomputed when the
  activities change; nothing is persisted. It is readable outside a recording.
- A failed read leaves the starting factor (or no curve for a ride) and a `warn` line in the debug
  log, as today.

**Key interfaces:**
- The Personal factor module (`personalFactor`, `historyFactor`, `historyActivityIds`,
  `startingFactor`): replaced by the Personal curve: its measure of a track per band, its
  selection of outings, the curve, and the Form.
- `trailAhead` / the walk over a profile: takes the curve and the Form in place of one factor.
- The recording store's `historyFactor`: moves to a reader of the curve that the recording card
  and the trail card both use.
- The duration format's callers on the ahead lines: a rough time gets its `~`.
- `GLOSSARY.md`: already holds Slope band, Personal curve, Form and Rough time.

**Acceptance criteria:**
- [ ] A stretch's band follows the ±4 % and ±12 % limits, on its mean grade over about 150 m
- [ ] An outing linked to a trail is measured on the trail's profile where it is on the trail,
      on its recorded altitude elsewhere
- [ ] A track with altitude outliers of 150 m or more over a few fixes gives a whole factor within
      15 % of the same track without them
- [ ] The window takes the last 6 months, at most 20 outings, and the last 5 when fewer are
      inside; only the faster half counts
- [ ] A slow outing added to a window of faster ones leaves the curve unchanged
- [ ] A walker faster than the formula uphill and on it downhill gets a descent estimate at the
      formula's time, not scaled by the uphill speed
- [ ] A band with too little data uses the sport's whole factor
- [ ] A ride with no qualifying outing shows distances only; with 1 or 2 its times read `~…`; from
      3 on, plain
- [ ] A hike with fewer than 3 qualifying outings shows `~` times
- [ ] The Form moves the estimate from the curve to the outing's own pace over its first 2 km
- [ ] The curve is readable outside a recording, and a saved, deleted or edited activity changes
      it without a relaunch
- [ ] A failed read logs a `warn` line and falls back as today
- [ ] **User:** on a hike along a trail with a climb then a descent, the time left at the summit
      is close to the time the descent takes

**Out of scope:**
- Companions and company (T-174).
- Removing altitude outliers from the recorded track and the stored gain (T-173).
- The trail card's moving time (T-31), which reads this curve.
