---
category: enhancement
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-11-26
blocked_by: []
---
# T-131: an activity has a sport (walk, hike, run, trail run, ride)

An activity gains a **sport**: the kind of outing it was. It is chosen when a recording starts,
known to the recording while it runs and stored with the activity. A trail gains an **intended
sport**. Both terms are in `GLOSSARY.md`.

Why (owner, brainstorm of 2026-11-25): the app is meant for walking, running, cycling or anything
else that follows a path, not for hiking only. Owner, 2026-11-28: this Ticket is built to open the
way for T-132 and is its piece 1; the app is not published, so nothing here has to stay compatible
with stored data beyond the owner's own.

## Found in the code

2026-11-25:

- No sport exists. `activities`, `recording_sessions` and `trails` have no such column; an activity
  is implicitly a hike.
- The time estimate is Tobler's hiking function (`toblerSeconds`) multiplied by the Personal factor.
  `historyActivityIds` takes the 5 most recent saved activities of 2 km or more, whatever they were,
  `historyFactor` their median, and `personalFactor` blends the recording in progress into it over
  its first 2 km, clamped between 0.5 and 2 (0.5 is 10 km/h on the flat).
- `RECORDING_OPTIONS` carries `activity: 'fitness'`, the OS hint of the location port.

2026-12-02:

- ▶ (`RecordButton`) starts at once: `startFromMap` → `startRecording`, with only the system prompts
  of `promptForStart` between the tap and the session.
- The trail followed is the trail selected on the map (`alongTrailId`); it is written to the session
  only at Stop (`linkTrailForSave`), and can be switched while recording.
- A recording has no name or title anywhere. With a trail its open card (`RecordingInfoSheet`) says
  `Along {trail.name}`; with none the card has no details.
- The save form (`ActivityForm`) opens with an empty name. Effort is an `EnumSelector` over an
  `EnumField`, shown elsewhere as an `EnumBadge`; a trail's difficulty is the same shape.
- A trail can be edited (`TrailForm`, reused by the edit route). A saved activity cannot: no route,
  no repository method.
- `EntityListItem` draws the same `walk-outline` icon for every trail and activity.
- `paceSpeedMode` is one persisted preference, toggled from the pill's third figure and read by
  `recordingFigures` alone.
- `isMovingStep` (stopped below 0.5 km/h) is read by the current pace and by the Personal factor.
- The jump rule's cap is `MAX_SPEED_MPS = 10` in the fix gate. Its tests hard-code allowances that
  follow from it, and the device-check walk plan's comment ("60 m per second-apart fix") too.
- The check hooks `record-start` (no argument), `record-save` (name, effort) and `import-gpx` (file,
  name, difficulty) know no sport.
- The Material Community icon set holds `walk`, `hiking`, `run`, `run-fast`, `bike` and `pencil`.

## Settled

Brainstorm of 2026-11-28 to 2026-12-01 and grilling of 2026-12-02, each on the owner's word.

**The sport**

- Five sports, in this order: walk, hike, run, trail run, ride. No "other", no sport made by the
  user. A fresh install preselects hike.
- A sport is a set of settings: it sets defaults and figures and never decides which features exist
  (ADR 0005, and T-132's ruling of 2026-11-28).
- A trail and an activity always have one. Every activity and trail already stored becomes a hike,
  and a stored sport the app cannot read is treated as hike.

**Choosing and changing it**

- ▶ runs the permission prompts as today, then opens the **start sheet**: the five sports and
  "Start now". Nothing is recorded until "Start now"; closing the sheet cancels.
- The sheet preselects the intended sport of the trail shown on the map, else the last sport used.
- The same sheet reopens from the recording's title line. Changing the sport during a recording
  relabels the whole outing. Switching the trail followed never changes the sport.
- The save form shows the sport and lets it be changed. Once saved, an activity's sport cannot be
  changed here (T-15).
- The trail form, on import and on edit, has a required Sport row, preselected with the last sport
  used.

**Where it shows**

- The recording's open card starts with the title line: the sport as a coloured word, "along
  <trail>" when a trail is followed, and a pencil that reopens the sheet. It is there with no trail
  too.
- The open card of a saved activity or a trail shows the sport as a coloured word before the name.
  One accent colour for every sport.
- List rows show the sport's icon in place of the walking person. The pill is unchanged.
- The save form's name is prefilled, "<Sport> along <trail>", or "<Sport> on <date>" with no trail,
  and follows a change of sport until the user types a name. This is T-30, folded in.

**Recording and the estimate**

- One cap for the jump rule, whatever the sport: 100 km/h. No cap per sport and no clean-up pass on
  save, so nothing that cannot be undone depends on the sport chosen at the start.
- One stopped rule for every sport, as today. The OS hint is left alone.
- The estimate stays Tobler times the Personal factor. The factor's history is read from saved
  activities of the same sport only. A sport with none starts from a starting factor, given here as
  a speed on the flat: walk 5 km/h, hike 5, trail run 8.5, run 10. The factor's fast limit goes from
  10 to 20 km/h on the flat.
- A ride shows no moving time; its distances and its climb line stay.
- A change of sport during a recording restarts the factor from the new sport's history, the
  recording in progress still blended in.
- Pace or speed stays a tap on the figure, remembered per sport: pace for the four on-foot sports,
  speed for ride.

**Dropped**

- A cap per sport, and a second, sport-specific pass at the end of a recording: one loose cap
  catches the incident the rule was written for (675 m in 5 s) and leaves nothing irreversible.
- A stopped threshold per sport: no ride has shown the need.
- An estimator per sport written by hand: the learned estimate (T-144) is the one mechanism for
  every sport.
- Sports as rows the user creates: confusing for now (owner, 2026-12-01). The sport is built as
  data so that this stays possible.

## Rulings this revises

Named so the spec states them. Archived specs are not rewritten.

- `2026-11-09-walking-time-ahead-design`, D87, D90, D92: the history is the 5 most recent
  activities whatever they were. It becomes those of the recording's sport. D86 (one formula)
  stands until T-144.
- `2026-10-27-fix-gate-design`: "what a walker can plausibly do", `MAX_SPEED_MPS = 10`, "Anything
  faster than 36 km/h is not recorded. What the app is for."
- `2026-11-06-hiking-ux-design`, D29 and D38: one persisted pace-or-speed choice. It becomes one per
  sport. D41 (the 0.5 km/h rule) stands.
- The record-activity spec and hiking-ux 4.11: the save form opens with an empty name.

## Neighbours

- T-132 is blocked by this Ticket and takes pieces 2, 4 and 5. Its field registry takes the sport's
  column, selector and badge over: they are written with the shapes effort and difficulty already
  use (`EnumField`, `EnumSelector`), not as a second way of adding one.
- T-144 (the learned estimate) replaces the per-sport factor and gives a ride its moving time.
- T-31 (moving time on a trail's card) reads the intended sport.
- T-15 (edit an activity) is where a saved activity's sport is corrected.
- T-11 (GPX export) and T-124 (Strava) would carry the sport out; T-24 (import an activity) needs
  one.
- T-134 (filters) offers the sport. T-137 (name, logo) follows from the app no longer being for
  hiking only. T-140 (translation) will translate the sport names and the title line.

## Brief

**Summary:** an activity and a recording have a sport, a trail an intended sport; the sport is
chosen in a start sheet, shown on the cards and lists, and read by the estimate, the pace figure
and the default name.

**Current behaviour:** there is no sport. ▶ starts a recording at once. A recording has no title,
the save form opens with an empty name, and every list row shows a walking person. The Personal
factor reads the 5 most recent activities of any kind. One pace-or-speed choice holds for every
recording. The jump rule rejects anything above 36 km/h.

**Desired behaviour:** as `## Settled` above. Edge and error cases:

- "Start now" then a refused capture: the refusal alert of today, and no session.
- The app killed while the start sheet is open: no session exists at relaunch.
- A relaunch during a recording: the recording keeps its sport.
- A stored sport that is not one of the five reads as hike on every screen and never throws.
- A sport with no saved activity of 2 km or more uses its starting factor; a failed read of the
  history does too.
- A change of sport on the save form changes the prefilled name only while the user has typed none.

**Key interfaces:**

- The sport: one list of the five stable codes with, for each, its name, its "-ing" form for the
  title line, its icon, its starting factor (none for ride) and its pace-or-speed default. Every
  screen and rule reads this list; no code tests for one sport by name.
- `activities`, `recording_sessions`, `trails`: each gains the sport. A migration gives stored rows
  hike.
- `startRecording()` / `startFromMap()`: take the sport chosen in the start sheet.
- `historyActivityIds()`: keeps only activities of the sport given.
- `historyFactor()`: returns the sport's starting factor, where it returns 1 today, when no track
  qualifies.
- `personalFactor()`: its fast limit allows 20 km/h on the flat.
- `trailAhead()` / `formatTrailAhead()`: give no moving time for a sport with no starting factor.
- `recordingFigures()` and the `paceSpeedMode` preference: the choice is read and stored per sport.
- `gateFixes()`: the jump allowance is computed from 100 km/h.
- `ActivityForm`, `TrailForm`: a Sport selector; `ActivityForm` receives a default name.
- `EntityListItem`: its icon is given by the row.
- Check hooks: `record-start` and `import-gpx` take a sport, `record-save` may change it; the
  device-check toolkit's commands follow.
- The last sport used is a persisted preference.

**Acceptance criteria:**

- [ ] A test ties the list of sports to the columns: each stored value is one of its codes, and an unknown code reads as hike
- [ ] Device: after the migration, every activity and trail already on the phone shows as a hike (the test that replays migrations is T-132's, owner, 2026-12-02)
- [ ] ▶ opens the start sheet after the permission prompts; no session exists until "Start now", and closing the sheet leaves none
- [ ] The start sheet preselects the shown trail's intended sport, and the last sport used when no trail is shown
- [ ] A session started from the sheet carries the sport chosen, and still does after a relaunch
- [ ] The recording's open card starts with the title line, with and without a followed trail, and its pencil reopens the sheet
- [ ] Changing the sport from that sheet changes the recording's sport and nothing else of it; selecting another trail while recording leaves the sport as it was
- [ ] The save form shows the recording's sport, saves the one chosen, and prefills the name as "<Sport> along <trail>" or "<Sport> on <date>"
- [ ] The prefilled name follows a change of sport, and stops following once the user has typed a name
- [ ] The trail form requires a sport on import and on edit, preselected with the last sport used
- [ ] A list row shows its sport's icon; an activity's and a trail's open card show the sport before the name
- [ ] `historyActivityIds()` returns only activities of the sport given, the 5 most recent of 2 km or more
- [ ] With no qualifying activity, the factor is the sport's starting factor: 5, 5, 8.5 and 10 km/h on the flat for walk, hike, trail run and run
- [ ] A factor faster than 10 km/h on the flat is kept, up to 20 km/h
- [ ] A ride's ahead lines give distances and the climb line, and no moving time
- [ ] A change of sport during a recording makes the factor read the new sport's history
- [ ] The pace figure starts on pace for the on-foot sports and on speed for ride; a tap is remembered for that sport only
- [ ] A fix 250 m from its anchor 10 s later is kept, and one 400 m away is rejected: the allowance follows 100 km/h plus the floor
- [ ] `record-start`, `record-save` and `import-gpx` accept a sport, and a device check can start a ride
- [ ] No code outside the list of sports compares a sport to a literal code
- [ ] The spec's `## Existing shape` names effort and difficulty as the first instances, and `## Failure modes` holds the cases above
- [ ] Device: a hike started from the sheet, changed to a run from the title line, then saved, shows as a run in the list and on its card
- [ ] **User:** the start sheet does not get in the way of a quick start

**Out of scope:**

- The learned estimate, the pace number per companion, company in the start sheet (T-144)
- Moving time on a trail's card (T-31)
- Editing a saved activity (T-15)
- The field registry, the per-sport choice of figures, head and details (T-132)
- A cap or a stopped threshold per sport, sports made by the user
- The app's name and tagline (T-137)
