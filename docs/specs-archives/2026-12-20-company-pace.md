---
date: 2026-12-20
closes: [T-174]
---
# The moving time with company goes at the pace of the slowest, from each companion's own speed on each slope

Terms are the glossary's: **Companion**, **Moving time**, **Slope band**, **Personal curve**,
**Form**, **Rough time**, **Sport**, **Feature**, **Field**, **Card**. Two terms change with this
work, and the glossary is updated by it:

- **Company** (new): the companions on one outing. It may be empty.
- **Companion curve** replaces **Companion factor**: how much slower or faster than the standard
  hiking formula a companion goes in each Slope band, in one sport. Until the companion has set the
  pace of an outing, it is only a floor: they were at least that fast.

From T-174, split from T-144 in its grilling (2026-12-10), and the owner's rulings of 2026-12-20 in
the session that wrote this spec.

## Problem Statement

The walker often goes out with people slower than them. The moving time on the recording's card is
the walker's own, whoever is there: with a slower companion, the time to the trail's end is too
short from the start, and the Form only catches up over the first 2 km. The slowness is also not
even: the owner's usual company is much slower uphill and about as fast downhill, so no single
number describes it.

The company is also only known at the end, on the save form, when it can no longer serve the
estimate.

## Solution

The walker picks who is coming on the start sheet, as chips under the sports. The company can be
changed during the recording, from the title line's pencil, and it fills the save form, where it
stays editable.

The app learns a Companion curve for each companion, in each sport: the same thing as the walker's
Personal curve, read from the outings that companion was on. With company, each stretch of the
trail takes the time of the slowest of the walker and each companion on that stretch's slope. A
companion as fast as the walker, or faster, changes nothing. A companion the app has only seen in a
larger group gives a Rough time, written with a `~`, until one outing with them alone has shown
their pace.

The walker is never asked whether an outing counts: filling in the company is the whole mechanism.

## User Stories

1. As a walker going out with a slower companion, I want the time left at the start to be the time
   the outing will take us, so that I can plan the day before the first 2 km are walked.
2. As a walker whose companion is much slower uphill and as fast downhill, I want the climbs
   estimated at their climbing speed and the descents at ours, so that the time is right at the
   summit too.
3. As a walker whose companion is slower downhill only, I want the descents alone lengthened, so
   that the climbs keep my time.
4. As a walker with a companion as fast as me, I want my own time unchanged, so that picking them
   costs nothing.
5. As a walker with a companion faster than me, I want my own time, so that the estimate never
   promises more than I can do.
6. As a walker with several companions, I want each stretch to take the slowest of us all, so that
   the group's time is the one shown.
7. As a walker, I want to pick my company on the start sheet, so that the estimate knows it from
   the first metre.
8. As a walker, I want my usual company one tap away on the start sheet, so that picking it takes a
   second.
9. As a walker, I want the start sheet's company to start empty, so that an outing alone needs no
   tap.
10. As a walker, I want to add a new companion on the start sheet, so that a first outing with
    someone is recorded as such.
11. As a walker who touches a chip, I want the start countdown to stop, so that the recording does
    not start while I am still choosing.
12. As a walker joined by someone on the way, I want to add them during the recording, so that the
    time follows the company from there.
13. As a walker whose companion turns back, I want to remove them during the recording, so that the
    time is mine again.
14. As a walker changing the company during a recording, I want the sheet to stay open after a chip
    tap, so that I can change several at once.
15. As a walker changing the sport from the same sheet, I want a sport tap to still close it, so
    that the change I know stays as quick.
16. As a walker, I want the time on the card to change as soon as I change the company, so that I
    see what it does.
17. As a walker, I want the company I picked at the start already filled in on the save form, so
    that I do not enter it twice.
18. As a walker, I want to correct the company on the save form, so that a wrong pick at the start
    is not saved.
19. As a walker whose app is killed during a recording, I want the company kept, so that the time
    and the save form are right after the relaunch.
20. As a walker with People off, I want no chips on the start sheet or the pencil's sheet, so that a
    feature I turned off asks me nothing.
21. As a walker who turns People off during a recording, I want the company kept with the
    recording, so that turning it on again brings it back.
22. As a walker, I want a companion's speed learned from the outings they were on, without being
    asked anything, so that saving stays quick.
23. As a walker, I want a companion's speed learned per sport, so that running with someone tells
    nothing of hiking with them.
24. As a walker, I want a companion's speed learned per slope, so that someone slow uphill only is
    not made slow everywhere.
25. As a walker, I want a companion's speed measured against the formula and never against mine, so
    that my getting faster moves nobody else.
26. As a walker, I want a companion read from the faster half of their outings, so that one outing
    in a slow group does not make them slow.
27. As a walker, I want the last six months of a companion's outings to count, and their last five
    whatever their age, so that their curve follows them as mine follows me.
28. As a walker with a companion I have only seen in a slow group, I want a `~` before the time
    that rests on them, so that I know it may be too long.
29. As a walker, I want that `~` gone once an outing with them alone has shown their pace, so that
    I know I can rely on the time.
30. As a walker with a companion who has no outing in this sport, I want my own time, so that an
    unknown companion never invents a slowdown.
31. As a walker whose club goes out as one, I want "Hiking club" to be one companion with its own
    curve, so that a large group is one tap.
32. As a walker who merges two companions, I want the curve of their outings together at once, so
    that I need not restart the app.
33. As a walker who renames or deletes a companion, I want the times to follow at once, so that the
    estimate never rests on someone who is gone.
34. As a walker who saves an outing with company, I want the next recording to count it, so that
    the companions' curves learn from each one.
35. As a walker whose company cannot be changed because the write failed, I want the old company
    left shown and a message, so that I know nothing changed.
36. As a walker whose history cannot be read, I want my own time all the same, so that one failure
    does not blank the card.
37. As a rider with no ride saved, I want distances only, whatever the company, so that I am not
    given someone else's time as mine.
38. As a walker having a slow day with company, I want the Form to keep bending my own curve as
    before, so that the times stay true once the outing is under way.
39. As a walker changing the company mid-outing, I want the Form kept, so that the times do not
    jump back to the start.
40. As the owner, I want nothing derived stored, so that the rule can be improved later and every
    past outing is read the new way.
41. As the owner, I want the debug log to say what a Companion curve was learned from, without a
    name, so that an absurd time with company can be explained from the field.
42. As an agent running a device check, I want to start a recording with a company from the
    toolkit, so that the estimate with company can be staged without the screen.

## Implementation Decisions

### Rulings revised

Of T-174's Brief, on the owner's word (2026-12-20):

- **One factor per companion gives way to a curve per Slope band.** One number cannot say "much
  slower uphill, as fast downhill", which is the owner's usual company. The reason the brainstorm
  dropped it ("speed per slope per company: almost every cell empty") counted each group apart; a
  curve per companion pools every outing that companion was on.
- **"Learning per slope band for a companion" is no longer out of scope**: it is the mechanism.
- **The slowest-of rule stays per stretch.** With a curve per companion it no longer counts the
  waiting twice, since the curve already is the group's pace on each slope.

Everything else of the Brief stands.

### The company of a recording

- **The recording session carries the company**: the names picked, one per key, in the order
  picked. It is a new column of the session's row, written in the write that creates the session
  and by a change during the recording. It survives a relaunch with the rest of the session.
- **Names, as the save form holds them.** A name with no companion behind it yet is kept as typed
  and becomes a companion at the save, as a name typed on the save form does. Nothing is written to
  the companions until then, so a discarded recording leaves none behind.
- **Starting.** The start takes the company with the sport. The log line of a start gains how many
  companions it has, never a name.
- **Changing.** One controller operation replaces the session's company, as the change of sport
  replaces its sport: one turn of the recording's serial queue, a failed write leaving the session
  as it was and logging a `warn` line with the two counts. The caller is told changed, unchanged or
  failed.
- **A failed change says so.** The sheet shows a toast, "Could not change the company". The failed
  change of sport, silent on the screen today, gets its own from the same path.
- **The Form is not reset** when the company changes.
- **The save form opens with the session's company** as the value of the companions' field, and it
  stays editable. With People off the field is not asked and nothing of it is saved, as today.
- **A save with nothing entered keeps the session's company**: the check hook's save without a
  company given, and the save that gives the phone back.

### The sheets

- **The sport sheet gains the company chips under the sports**, in both of its forms, while People
  is on: the names input the save form uses, through the companions' field, with its "+" and its
  suggestions. It is labelled "Who is coming". The start form opens on an empty company at each
  presentation.
- **The start form.** A chip tap, or opening "+", stops the countdown for good, as a sport tap
  does. "Start now" starts with the sport and the company shown.
- **The edit form.** A chip tap, or a name added, applies at once and leaves the sheet open; a
  sport tap still changes the sport and closes it.
- **The "+" box in a sheet** is the sheet's own input, kept above the keyboard by the sheet, as the
  rename sheet's box is. The names kit takes which of the two it draws.
- **The sheet asks whether People is on; the estimate never does.** With People off the chips are
  gone, the session keeps the company it has, and the times keep following it.

### The Companion curve

- **The same computation as the Personal curve**, over other outings: the saved activities of the
  sport that the companion was on. Same window (2 km or more, the last 6 months, at most the 20
  most recent, the 5 most recent whatever their age with fewer inside), same measure of an outing,
  same qualifying rule, same faster half by whole factor, same pooling per band, same fallback of a
  band with under 500 m pooled to the whole factor of the pool. It is written against the sport's
  formula as the walker's is, so the two compare band by band.
- **A companion is matched by the key of their name**, as everywhere else. A rename, a merge or a
  delete needs nothing: the curves are derived from the links each time they are read.
- **With no qualifying outing in the sport**, a companion has no curve and adds nothing.
- **Set the pace.** A companion has set the pace once one qualifying outing of their window had
  them as its only companion and took longer than the walker's Personal curve, without the Form,
  gives for the ground it measured. Until then their curve is a floor.
- **Nothing is stored.**

### The estimate

- **The slowest of each stretch.** With company, the time over ground of one Slope band is the
  largest of the walker's (their curve times the Form) and each companion's (their curve, no Form).
  The ahead calculation is unchanged: it is handed moving times that already hold the rule.
- **Rough.** The times are Rough times when the walker's own are, or when a companion whose curve
  is still a floor is slower than the walker's curve, without the Form, in at least one band.
- **A walker with no curve has no time**, whatever the company.
- **The company read is the session's.** The trail card (T-31) will read the walker's own time: no
  company is known there.

### The reader

- **The curve store holds the companions' curves beside the walker's**, by sport and by name key,
  read when something shows them and kept in memory. They follow the activities store's version as
  the walker's do: a save, a delete, a rename, a merge make them stale; those on screen are read
  again at once; the curve held stays in use until the new one is ready; a read overtaken is
  dropped.
- **An outing is read and measured once per read**, whichever curves it serves, with a frame
  between two outings.
- **The debug log.** Each companion's read writes an `info` line in the `recording` area: the
  sport, how many outings qualified and counted, the whole factor, the multipliers, whether they
  have set the pace, and the duration. A failed read writes a `warn` line with the error's class,
  and the times fall back to the walker's own. No line holds a name, a coordinate or a date.

### The device-check toolkit

- `record start` takes `--with <name>`, repeatable, as `record save` does. `record save` without
  `--with` keeps the session's company; given, it replaces it.

### The documents

- The glossary: **Company**, **Companion curve** in place of **Companion factor**, and
  **Companion** no longer "chosen on the save form" alone.
- The features document: what People and Ahead are built from, and the moving time module's part.
- The debug-log document: the new lines.

## Testing Decisions

A good test gives saved outings with their companies, a company and a trail, and reads a line of
text, a `~`, a stored session or a log line. It never looks at which outings were picked or how a
curve is held. Tracks are synthetic; tests hold no real coordinate and no real name. The five seams
were agreed with the owner.

- **The curve store to the ahead line's text** (existing). Over mocked repositories, through the
  ahead calculation and its formatter. Cases: a companion slower uphill only lengthens the climb
  and leaves the descent; a companion as fast or faster leaves the walker's line; two companions,
  the slowest per band; the faster half of a companion's outings; a companion's window; one sport
  never reads another's outings; no qualifying outing adds nothing; a floor slower than the walker
  gives `~`, an outing alone with them takes it away; a floor not slower gives none; a merge (the
  links moved) gives the curve of the outings together after the activities republish; a late read
  dropped; a failed read's `warn` line and the walker's own time; the `info` line and its lack of a
  name; a ride with no curve stays without a time. Prior art: the curve store's tests and their
  saved-activity support.
- **The repositories on real SQLite** (existing). The session created with a company reads back
  with it; a change replaces it; a session stored before the column reads an empty company; the
  migration replays. Prior art: the activities repository's SQLite tests and the migrations test.
- **The recording controller** (existing). A start writes the company in the write that creates
  the session; a change writes, updates the store and logs counts only; a failed write leaves the
  store and answers failed; a change waits its turn behind a pause; a relaunch hydrates the
  company; a save with nothing entered keeps it. Prior art: the change of sport's tests.
- **The rendered save form** (existing). It opens with the session's company selected, a chip tap
  removes one, the save gives what is shown; with People off nothing is asked or saved. Prior art:
  the form's "who was there" tests.
- **The rendered sport sheet with its start and edit hooks** (new). Chips only with People on; the
  start form empty at each presentation; a chip tap stops the countdown; "Start now" starts with
  the company shown; on the edit form a chip tap changes the company and leaves the sheet
  presented, a sport tap dismisses it; a failed change shows the toast and the old company. Prior
  art: the map card's rendered tests, the countdown hook's test.

Beside them, the hook that holds the times to the recording gains a case for the session's company
reaching the times, and the check hooks' and the toolkit's own tests cover `--with`.

Checks an agent runs on the phone, in the final check: the chips on the start sheet and their
absence with People off; the company surviving a kill; the save form filled in; the time on the
card changing with the company and its `~`; the "+" box above the keyboard in the sheet.

Checks only the owner can do: on an outing with a slower companion picked at the start, the time
left at the start is close to the time the outing takes; the start sheet with its chips still
feels quick to pass.

## Existing shape

- **The Personal curve** is the first instance of a curve learned from outings, and the Companion
  curve is the second. Nothing is copied: the curve of a set of outings is one computation, given
  the walker's outings or a companion's. What is extracted is the choice of the outings (a sport's,
  or a sport's with one companion on them) and the store's reading of several curves from one pass.
- **The change of sport** is the first change of a running session from the title line's sheet:
  controller operation, serial turn, failed write, log line. The change of company follows it, and
  the two share how the sheet tells a failure.
- **The save form's names input** is the first use of the chips through a links field. The sheets
  are its second and third: the same input, given the field, with the box it draws chosen by where
  it stands.
- **The start sheet's countdown** already stops on a touched sport; a touched chip is the same
  touch.
- **The names stores** already make every reader of the companions follow the activities; the
  curves follow the same version.
- **`record save --with`** is the first company given through the toolkit; `record start` takes it
  the same way.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| No company picked | The walker's own time, as today | — |
| A companion with no qualifying outing in the sport | The walker's own time, no `~` from them | Outings saved with them |
| A companion only seen in a group | Their curve applies, with `~` when it is the slower | One outing with them alone |
| A companions' read fails | The walker's own time, and a `warn` line | Read again when next asked or when the activities change |
| A companions' read is still running | The walker's own time for those moments, then the company's | Automatic |
| The write of a change of company fails | The old company shown, a toast, a `warn` line | Tap again |
| The start is refused or cancelled after chips were picked | Nothing recorded, nothing stored | The next presentation starts empty |
| The app is killed while recording | The company is back with the session | — |
| People turned off during a recording | No chips; the times keep the company; the save asks and stores no company | Turn People on before saving |
| A companion renamed, merged or deleted while a recording holds their name | The session keeps the name as picked: they add nothing to the time, the chip stays selected, and the save stores that name again | Unpick the old name on the pencil's sheet or the save form |
| The walker has no curve (a ride with no ride saved) | Distances only | A first saved ride |
| A blank or doubled name typed in "+" | Nothing added, or the one already there selected | — |
| The network drops, a permission is refused | Nothing: the company uses neither | — |
| The sheet's content throws at render | The app's error boundary, as for any sheet | — |

## Out of Scope

- A faster companion pulling the walker along: outings with them enter the walker's own faster
  half, so the time alone runs short until the Form corrects it. Ruled out by the owner
  (2026-12-20); a Ticket if the field asks.
- Telling who in a group of several was the slow one.
- The trail card's time with company (T-31 shows the walker's own).
- A last-used or suggested company on the start sheet.
- A long-press rename on a chip (T-196), on these sheets as on the save form.
- Carrying a rename, merge or delete into a running recording's company.
- Editing a saved activity's company (T-15).

## Further Notes

- The owner's case that set the shape: alone, their climbing speed is half their descending speed;
  with their usual company it is a quarter, the descents unchanged.
- Since the walker's curve is their faster half, most outings alone with one companion run slower
  than it gives, so a companion usually sets the pace on the first such outing.
- A companion's curve is the pace of the outings with them, the walker's waiting included both
  ways. On ground like those outings it is right; it cannot be better than what was walked together.
- The rename during a recording shares its open point with T-196: both hold a selection as names.
- "Who is coming", the toast's words and the floor's rule of "at least one band" are this spec's
  calls.
