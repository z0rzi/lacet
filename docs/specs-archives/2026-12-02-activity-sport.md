---
date: 2026-12-02
closes: [T-131]
---
# An activity has a sport

From the owner's brainstorm of 2026-11-28 to 2026-12-01 and grilling of 2026-12-02, recorded in
T-131. Terms are the glossary's: **Sport**, **Intended sport**, **Moving time**, **Personal
factor**, **Fix**, **Point**, **Jump**, **Anchor**, **Card**, **Pill**. ADR 0005 holds the rule this
work is built on: a sport is a set of settings, never a branch in the code.

It is piece 1 of T-132 (features), which is blocked by it.

## Problem Statement

The app treats every outing as a hike. It has no way to say that an activity was a run or a ride,
and what it assumes follows from that silence:

- a ride loses its points on any descent above 36 km/h, because the jump rule judges a fix against
  what a walker can do;
- the moving time of a hike is skewed by a run saved the week before, because the Personal factor
  reads the last five activities whatever they were;
- pace or speed is one choice for every outing;
- a recording has no title anywhere, a saved activity starts with an empty name, and every row of
  every list shows the same walking person.

The owner wants the app to serve walking, running, cycling and whatever else follows a path, and
wants the features that come next (T-132) to keep their choices per sport. None of that can start
while the app does not know the sport.

## Solution

An activity has a **sport**: walk, hike, run, trail run or ride. A trail has an **intended sport**.

Pressing ▶ opens a **start sheet** with the five sports and "Start now". The sheet comes with the
right sport already selected, the trail's intended one or the last one used, so the usual start is
one more tap and no thought. The sport can be changed while recording, from the title line of the
recording's card, and once more on the save form.

The sport then shows wherever the outing does: a title line on the recording's card ("Hiking along
<trail>"), a coloured word in the summary row of an activity's or a trail's card, the sport's icon in
every list row, and a ready-made name on the save form ("Hike along <trail>").

Three rules read it. The Personal factor learns only from activities of the same sport, and starts
from a sensible speed when there is none. Pace or speed is remembered per sport. A ride shows no
moving time, since the hiking formula does not describe a bike.

One rule stops caring who is moving: the jump rule allows 100 km/h for everyone. Nothing that
cannot be undone depends on the sport chosen at the start, so a wrong choice is always repaired by
changing it.

## User Stories

1. As a walker, I want to say what kind of outing I am starting, so that the app treats a run as a run.
2. As a walker, I want the start sheet to come with the right sport already selected, so that the usual start costs one tap.
3. As a walker starting on a trail, I want the trail's intended sport selected, so that I do not choose it twice.
4. As a walker starting with no trail shown, I want the last sport I used selected, so that my habit is the default.
5. As a walker on a fresh install, I want hike selected, so that the sheet is never empty.
6. As a walker, I want nothing recorded until I press "Start now", so that opening the sheet by mistake leaves no trace.
7. As a walker, I want to close the start sheet with its backdrop, a swipe or back, so that cancelling is what I expect of a sheet.
8. As a walker, I want the permission prompts answered before the sheet opens, so that I never choose a sport for a start that is then refused.
9. As a walker with a recording waiting to be saved, I want ▶ to take me to the save form as today, so that the sheet never hides an unfinished activity.
10. As a walker, I want the recording's card to say what I am doing and along which trail, so that the recording has a title.
11. As a walker recording with no trail, I want that title line too, so that I can still see and change the sport.
12. As a walker, I want a pencil on the title line that reopens the sheet, so that I can correct the sport mid-outing.
13. As a walker who changes the sport mid-outing, I want the whole outing relabelled, so that I do not end up with two half activities.
14. As a walker who changes the sport mid-outing, I want the moving time to follow my history in the new sport, so that the estimate matches what I am now doing.
15. As a walker who switches to another trail while recording, I want my sport left alone, so that selecting a trail never changes what I said I was doing.
16. As a walker whose app was killed mid-recording, I want the recording to come back with its sport, so that a relaunch loses nothing.
17. As a walker, I want the save form to show the sport and let me change it, so that I have a last chance to correct it.
18. As a walker, I want the save form's name already filled in from the sport and the trail, so that saving does not start with typing.
19. As a walker with no trail, I want the name filled in from the sport and the date, so that it is still ready.
20. As a walker who changes the sport on the save form, I want the suggested name to follow, so that the name and the sport agree.
21. As a walker who typed a name of their own, I want it left alone when I change the sport, so that my words are not overwritten.
22. As a walker, I want an activity's card to show its sport beside its effort, so that I know what it was at a glance without the name read twice.
23. As a walker, I want each list row to carry its sport's icon, so that I can tell a run from a hike without reading.
24. As a walker, I want one accent colour for the sport word whatever the sport, so that colour keeps meaning effort and difficulty.
25. As a walker importing a trail, I want to say what it is for, so that the app knows which sport to offer when I start on it.
26. As a walker importing a trail, I want that choice preselected with the last sport I used, so that importing costs no extra tap.
27. As a walker, I want to change a trail's intended sport from "Edit trail", so that a wrong choice is not permanent.
28. As a walker, I want a trail's card and list row to show its intended sport, so that I can tell my running loops from my hikes.
29. As a walker with activities and trails saved before this change, I want them all to be hikes, so that nothing is left without a sport.
30. As a runner, I want the moving time to learn from my runs only, so that last week's hike does not slow my estimate.
31. As a hiker, I want my hikes' estimate untouched by my runs and rides, so that it stays as good as it was.
32. As a runner on a first run, I want the estimate to start from a running speed, so that it is not a walker's time.
33. As a fast runner, I want the estimate to follow me above 10 km/h on the flat, so that it is not capped at a slow run.
34. As a rider, I want no moving time shown, so that I am not given a walker's estimate for a bike.
35. As a rider, I want the distance to the trail's end and the next climb still shown, so that the card stays useful.
36. As a rider, I want speed in the pill by default, so that the figure reads the way riders read it.
37. As a walker or runner, I want pace in the pill by default, so that the figure reads the way I read it.
38. As a walker, I want my tap on the figure remembered for that sport only, so that preferring speed on a ride does not change my hikes.
39. As a rider, I want a fast descent recorded whole, so that my track has no holes.
40. As a walker who started as a hike and got on a bike, I want my points kept all the same, so that correcting the sport afterwards is enough.
41. As a walker, I want a GPS jump still rejected, so that the looser cap does not let a straight red line back in.
42. As the owner reading the debug log, I want the sport of a start and each change of sport logged, so that a field report says what the app believed.
43. As an agent running a device check, I want to start a recording with a sport, save with one and import a trail with one, without the screen, so that a check can cover a ride.
44. As an agent adding a sport later, I want to add one entry to one list and have every screen and rule follow, so that a sport is never spread over the code.
45. As an agent, I want a gate that goes red when code compares a sport to a literal, so that ADR 0005 holds without a reviewer remembering it.
46. As the agent building T-132, I want the sport written with the shapes effort and difficulty use, so that the field registry takes it over like them.
47. As a walker, I want the start sheet to start by itself after a short countdown I can see, so that the usual start costs no tap at all.
48. As a walker, I want touching a sport to stop the countdown, so that the app never starts while I am choosing.
49. As a walker, I want each sport's button to carry its icon, so that I find it without reading.

## Implementation Decisions

### The sport

- **One list, in its own module.** The five sports in their order, each with a stable code, its
  name ("Hike"), its form for the title line ("Hiking"), its icon from the Material Community set
  (walk, hiking, run, run-fast, bike), its starting factor and its pace-or-speed default. The codes
  are what is stored; a name or a position never is. The module depends on nothing of the app but
  the theme's colours, so data, recording, elevation and the screens can all read it.
- **Read as values, never as an identity.** A rule asks the list "what is this sport's starting
  factor", never "is this a ride". A ride has no starting factor, and that absence is what hides
  its moving time. No file outside the module compares a sport to one of the codes; an
  architecture gate enforces it.
- **The shape effort and difficulty have.** The module exposes the sport as an enum field (name,
  values, label, colour) so the existing selector of chips serves the start sheet and both forms.
  Its colour is the accent for every value. Each sport's chip carries the sport's icon, and the
  selector's chips wrap onto a new line when they do not fit on one.
- **Reading a stored sport** goes through one function of the module: a value that is not one of
  the codes reads as hike. The repositories call it when they map a row, so no screen sees
  anything but a sport.

### Storage

- `activities`, `recording_sessions` and `trails` each gain a sport column, text, not null, with
  hike as its default. The migration is three added columns, so every stored row becomes a hike
  with no rebuild of a table.
- The activity, its summary and its overview row, the recording session, the trail and its summary
  carry the sport. Starting a session takes the sport; a repository method changes a session's
  sport, as one marks its linked trail today; creating an activity and creating or updating a trail
  take it.
- **The last sport used** is a persisted preference, hike until set. It is set when a recording is
  given a sport: at "Start now", at a change from the title line, and when an activity is saved.
- **Pace or speed per sport** replaces the single persisted choice: the preference holds only the
  sports whose choice the user changed by a tap, and a sport not in it reads its default from the
  list. The old single value is not migrated: the app has one user, and the defaults say what they
  had (pace) for every on-foot sport.

### Starting, and changing the sport

- **▶** keeps its first check: with a session already there, it goes to the save form. Otherwise
  it runs the prompts of today's start gate, and on "ready" presents the start sheet. A refusal
  shows today's alert and no sheet.
- **The start sheet** is the app's modal sheet: the sport's selector and a "Start now" button. Its
  preselection is a pure function of the map's selection and the preference: the selected trail's
  intended sport, else the last sport used.
- **The countdown.** In its start form, the sheet starts the recording by itself 4 s after it is
  presented, with the sport selected, through the same path as "Start now". "Start now"'s
  background fills as a progress bar over those 4 s. A tap on a sport stops the countdown for good:
  the bar empties and "Start now" is then needed. Closing the sheet, or the app leaving the
  foreground, cancels it. The countdown's state is a pure function of the time elapsed and whether
  the user touched a sport. The edit form has no countdown.
- **"Start now"** starts the recording with the sport chosen, through the start that exists (same
  gate, which now has nothing to ask; same refusals and alerts; same concurrent-tap rule). The
  session is created with its sport in the one write that creates it.
- **The same sheet in edit form** is opened from the title line's pencil while recording or paused:
  the selector on the session's sport, and choosing one changes the session at once and closes the
  sheet. The change goes through the recording's serial queue like pause and resume, writes the
  session row, then the store.
- **A trail switch never writes the sport.** Selecting another trail while recording changes the
  trail followed and nothing else.
- Each start logs its sport and whether a tap or the countdown started it, and each change logs the
  old and the new one, in the `recording` area.

### Where it shows

- **The title line** opens the recording card's details, with or without a trail: the sport's
  title form in the accent colour, then "along <trail>" when one is followed, then the pencil, an
  icon button with an accessibility label. Its text is a pure function of the sport and the trail's
  name. It replaces today's "Along <trail>" line. A recording with no trail, which has no details
  today, has this line.
- **The card of a saved activity or a trail**: the sport's name in the accent colour in the shared
  summary row, beside the effort or difficulty, as a second badge. The title row holds the name
  alone: a word before it doubled any name that starts with the sport ("Hike Hike with Sherlock",
  owner, 2026-12-02). No pencil: a saved activity's sport is not editable here, and a trail's is
  edited in its form.
- **List rows**: the shared row takes its icon from the row it is given, the activity's sport or
  the trail's intended sport, wherever that row is used (the two lists, a family's list, a
  cluster's list).
- **The pill** is unchanged.

### The forms

- **Save activity**: a Sport selector, on the recording's sport. The name opens on the default name,
  a pure function of the sport, the linked trail's name and the start date: "<Sport> along <trail>",
  or "<Sport> on <date>" in the app's date format. While the name field still holds a default name,
  a change of sport replaces it with the new one; once the user has edited it, it is theirs. "Name
  and effort are needed" stands.
- **Trail** (import and edit, one form): a required Sport row. On import it opens on the last sport
  used; on edit, on the trail's own.

### The estimate

- **History of one sport.** The activities the Personal factor reads are the 5 most recent of 2 km
  or more *of the session's sport*.
- **Starting factor.** When none qualifies, and when the read fails, the history factor is the
  sport's starting factor, where it is 1 today. It is stored as a speed on the flat and converted
  against Tobler's own flat speed: walk 5 km/h, hike 5 (the formula itself), trail run 8.5, run 10.
- **Fast limit.** The factor's clamp allows 20 km/h on the flat, where it allows 10 today. The slow
  limit stands.
- **The history is read again when the session's sport changes**, as it is when a segment begins.
  The blend with the recording in progress is unchanged.
- **No moving time without a starting factor.** For such a sport the ahead lines carry distances
  and heights only: "Trail end in 3.2 km", "Next climb in 1.2 km · 80 m to climb", "Climbing · 80 m
  to the top". "At the trail end", "No climb left" and "Not on the trail" are as today.

### The pace figure

- The pill's third figure reads its mode for the session's sport, and a tap stores the other mode
  for that sport alone.

### The jump rule

- The allowance is computed from 100 km/h, where it is computed from 36. The floor of 50 m, the
  accuracy rule, the anchor and the candidate are untouched. The rule still heals itself, sooner
  than before since the allowance grows faster.

### Check hooks and the device-check toolkit

- `record-start` takes an optional sport, hike when absent. `record-save` takes an optional sport
  that replaces the recording's. `import-gpx` takes an optional sport, hike when absent. A sport
  that is not one of the codes is refused like any bad argument. The toolkit's commands and the
  device-check skill's text follow, and the walk plan's comment on the jump rule is corrected.
  Existing check plans keep working unchanged.

### Rulings revised

- Walking-time-ahead spec, D87, D90, D92: the history is no longer "whatever they were". D86, one
  formula, stands until T-144.
- Fix-gate spec: "what a walker can plausibly do", the cap of 10 m/s, and its accepted consequence
  "anything faster than 36 km/h is not recorded".
- Hiking-ux spec, D29 and D38: one persisted pace-or-speed choice becomes one per sport. D41, the
  stopped rule, stands and is one rule for every sport.
- Record-activity spec and hiking-ux 4.11: the save form no longer opens on an empty name.
- Glossary: Walking time is now **Moving time**; the user-facing lines never used the term.

## Testing Decisions

A good test here states a behaviour through a module's public functions: what a session's sport is
after a start, which activities a history holds, what text a line shows. It does not assert which
internal call was made. Rendering, the sheet and the forms are confirmed on the phone, once, in the
work's final check.

- **The list of sports** (new): the five codes in order; every sport has a name, a title form and
  an icon; the starting factors convert to the four speeds; an unknown stored value reads as hike.
  Beside it, four pure functions: the start sheet's preselection, the countdown's state, the title
  line's text, the default name and when it follows a change of sport.
- **The architecture gate** (new, with the other gates): it goes red on a file outside the sport
  module that compares a value to a sport's code or switches on one, and is proven by a fixture
  that fails it.
- **Personal factor** (existing tests): a history filtered by sport; the starting factor with no
  qualifying track; a factor faster than the old limit kept, and clamped at the new one.
- **Fix gate** (existing tests): the allowances that follow from 100 km/h; a jump of the size of
  the 2026-10-26 incident is still rejected.
- **Recording controller and store** (existing tests, repository and location port mocked): a
  session starts with the sport given; a refused gate creates none; a relaunch hydrates the sport;
  changing the sport writes the session and reads the history again; marking a linked trail leaves
  the sport as it was.
- **Recording figures and the preferences store** (existing tests): the default mode per sport, a
  tap remembered for one sport, the last sport used.
- **Ahead lines** (existing format tests): with and without a moving time.
- **Mapping and repositories** (existing tests): the sport read from a row and written with it; an
  unknown value read as hike.
- **Check hooks** (existing tests): the three hooks parse a sport, default it, and refuse a bad one.

No test replays the migration: Jest has no database engine here, and that seam is T-132's to build
(owner, 2026-12-02). The migration is confirmed on the phone, on the owner's stored data.

Checks only the user can do:

- the start sheet does not get in the way of a quick start (feel);
- a real ride with a descent above 36 km/h is recorded whole (field GPS, a bike);
- on a real run, the moving time is believable from the first kilometre (field).

## Existing shape

- **Effort and difficulty** are the first instances of "a value from a short list, chosen with
  chips, shown as a word": an enum field, the selector, the badge. The sport is the third. It reuses
  the enum field, the selector and the badge as they are; nothing is copied. On a card it is a
  second badge in the shared summary row, once, for activities and trails together.
- **Marking a session's linked trail** is the first instance of changing one field of the running
  session: repository method, then the store's session. Changing the sport follows it step for
  step.
- **The Layers sheet and the offline layer chooser** are the first instances of a modal sheet
  presented from the map. The start sheet is one more holder of the same modal sheet.
- **The moving stopwatch** (`useMovingStopwatch`) is the first instance of a screen ticking on an
  interval with a reactive clock; the start countdown's hook follows it. Its fill is new: the record
  button's hold ring is an SVG stroke and shares nothing with a button's background.
- **The pill's content function and the recording banner's text** are the first instances of a
  screen's text decided by a pure, tested function. The title line, the default name and the
  preselection follow them.
- **The shared list row** already serves trails and activities; its icon becomes a prop, nothing is
  forked.
- **The persisted preferences** already hold the pace-or-speed choice; it changes shape in place
  and the last sport used joins it.
- **Extracted to be shared**: the sport module itself, written so T-132's field registry can take
  its column, its selector and its word over as it takes effort's. Nothing else is new enough to
  share.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| A permission or location refused at ▶ | Today's alert; the start sheet does not open | ▶ again |
| The start sheet closed without "Start now" | Nothing recorded, no session | ▶ again |
| The app killed while the start sheet is open | No session at relaunch; the map as before | ▶ again |
| "Start now" while capture cannot start (the app went behind, location turned off meanwhile) | Today's refusal alert, no session | ▶ again |
| Two taps on "Start now" | One session, as two taps on ▶ today | — |
| "Start now" tapped as the countdown ends | One session: the countdown and the tap are two starts, held by the same rule | — |
| The app sent behind while the countdown runs | The countdown stops; nothing recorded; the sheet stays open on return | "Start now" |
| The app killed while recording | The recording comes back with its sport | Automatic |
| The write of a changed sport fails | The sheet closes, the title line keeps the old sport, a `warn` line in the debug log | Change it again |
| A stored sport that is not one of the five | Shown and treated as a hike everywhere | Edit the trail; an activity keeps it until T-15 |
| No saved activity of the sport qualifies | Times from the sport's starting factor, then the live factor over 2 km | Automatic as outings are saved |
| The history read fails | Times from the starting factor; the `warn` line of today | The next start, resume, relaunch or change of sport reads again |
| A sport with no starting factor (ride) | Ahead lines with distances and heights, no time | T-144 |
| The preferences fail to hydrate | Hike preselected, each sport on its default mode; the `warn` line of today | The next choice is stored |
| A trail deleted while its intended sport is preselected in an open sheet | The sheet keeps the sport it showed | — |
| A fix above the old cap on a hike (a jump under 100 km/h with a good accuracy) | A point kept that was rejected before: a short spike on the line | The accuracy rule and the candidate still apply; a real recording showing it reopens the cap |
| Empty trail name or an activity with no trail | The default name falls back to "<Sport> on <date>" | — |

## Out of Scope

- The learned estimate, a moving time for a ride, pace numbers per companion and company in the
  start sheet: T-144.
- A moving time on a trail's card: T-31.
- Changing a saved activity's sport: T-15.
- The field registry and the per-sport choice of figures, head and details: T-132.
- A cap or a stopped threshold per sport; sports made by the user; an "other" sport.
- The sport in a GPX export (T-11), in an imported activity (T-24), in filters (T-134).
- The app's name and tagline: T-137. Translation of the sport names: T-140.
- A test that replays migrations: T-132.

## Further Notes

- The start sheet adds one tap to every start. The owner accepted it for what it buys (the sport
  now, company later); its feel is theirs to judge on the phone.
- T-132's ruling of 2026-11-28, "no feature is tied to a type in code", and ADR 0005 are the same
  rule seen from two sides. A reviewer who meets a comparison to a sport's code has found a defect,
  not a shortcut.
- The looser cap was chosen over a cap per sport so that the sport chosen at the start decides
  nothing irreversible: rejected fixes are never stored.
