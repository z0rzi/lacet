---
date: 2026-12-08
closes: [T-132]
---
# The app's features come from one list, and the save form's fields from a registry

From the owner's brainstorm of 2026-11-25 to 2026-11-28 and the grilling of 2026-12-07 and
2026-12-08, recorded in T-132. Terms are the glossary's: **Feature**, **Field**, **Section**,
**Head**, **Figure**, **Card** (detail card), **Pill**, **Sport**, **Family**. ADR 0005 holds: a
sport is settings, never a branch.

It is piece 1 of 10 of the features work. T-157 to T-165 build on it, and each one is blocked by it
directly or through another.

## Problem Statement

The walker has a growing set of small things they would like an activity to keep or show: who was
there, a rating, the weather, kcal, splits. Each walker wants a different subset, and nothing in the
app lets them say which.

Today the app has two such things, effort and a free text, and both are fixed. Effort is asked on
every save and the form refuses a save without it, so a short daily walk cannot be saved before a
level of effort is chosen. The free text is called "Comments" and is only visible on the activity's
own card. Neither can be turned off.

Behind the screen the same rigidity costs every later idea: the save form, the activity's card, its
list row and the schema each name effort and the comments one by one, so each new field means edits
in the same shared files. And no test runs the database migrations, so a change to the `activities`
table is proven only on the owner's phone, on the owner's data.

## Solution

The app has one list of **features**. Settings gains a **Features** page that shows them, each with
its icon, its name, a line saying what it does, and a switch. Turning a feature off removes what it
asks and what it shows from the whole app at once, without a restart; what was already stored is
kept and comes back when the feature is turned on again.

Two features have a field today, **Effort** and **Description** (today's comments). The save form
asks them only while their feature is on, and both are optional: a save icon at the top of the form,
beside its title, saves at once, so the usual save is one tap; a Save button also ends the form.

A trail's list of activities shows each activity's description under its name, on two lines at
most, so the walker reads what each outing was like without opening it.

Nothing else changes to the eye. Activities saved before the update keep their effort, their text
and their track.

## Existing shape

- **A list of typed entries read as values**: the sport list is the precedent. The feature list and
  the field registry take its shape: one list in its own module, stable codes stored, one function
  that reads a stored code, nothing outside the module comparing against a literal.
- **A persisted choice kept as a difference from the defaults**: pace or speed per sport, in the
  preferences store. The feature switches sit beside it with the same partialize, the same
  hydration merge and the same "an entry equal to its default is removed".
- **An enum value's selector and badge**: `EnumField`, `EnumSelector`, `EnumBadge`, used by effort,
  difficulty and sport. Reused as they are; the registry holds effort's enum field.
- **A Settings row**: `SettingsRow`, a row with an icon, a label and a chevron. It is extended to
  carry a subtitle and a trailing control, so the Features page and the Settings page share one
  row; no second row component is written.
- **An entity's summary in a list row and a card**: `EntitySummary` and the card's summary row,
  which today require a badge. Both learn to render with the badges they are given, none included;
  the trail's difficulty keeps passing its own.
- **A header's action**: none before this work (added with Task 07, after the owner's ruling).
  `HeaderAction` is the first, set from the screen through expo-router's `headerRight`, and
  `HeaderIcon` is extracted from `AppHeader`'s Back button so both share one look.
- **A migration test**: none exists. Nothing to share; the harness this work adds is the first
  occupant and T-157 to T-159 are its next users.

## User Stories

1. As a walker, I want one page that lists what the app can record and show, so that I know what exists.
2. As a walker, I want each feature to carry an icon, a name and a line of description, so that I understand it before turning it on.
3. As a walker, I want a switch per feature, so that I keep only what I use.
4. As a walker, I want a switch to take effect at once, so that I see what it does without restarting the app.
5. As a walker, I want my switches kept across restarts, so that I set them once.
6. As a walker on a fresh install, I want sensible features already on, so that the app is useful before I visit Settings.
7. As a walker whose stored preferences cannot be read, I want the defaults, so that the app still opens and nothing I stored on activities is lost.
8. As a walker, I want Time and Distance listed with no switch, so that I see they are part of the app and cannot break it.
9. As a walker, I want no switch on a feature whose switch would change nothing yet, so that no control lies to me.
10. As a walker, I want to find Features from the Settings page in one tap, so that it is not hidden.
11. As a walker, I want the Features page to tell me the cards and the pill are arranged from the card itself, so that I do not look for that in Settings.
12. As a walker with many rows in Settings, I want the page to scroll, so that every row is reachable on a small screen.
13. As a walker who turns Effort off, I want the save form to stop asking it, so that saving is shorter.
14. As a walker who turns Effort off, I want the effort badge gone from every card and list row, so that a feature I do not use takes no room.
15. As a walker who turns Effort back on, I want the efforts I gave before shown again, so that turning a feature off never costs data.
16. As a walker who turns Description off, I want its field and its text gone everywhere, so that the cards are shorter.
17. As a walker who turns Description back on, I want my texts back, so that the switch is safe to try.
18. As a walker, I want to save an activity without choosing an effort, so that a short walk is saved in one tap.
19. As a walker, I want an activity saved without effort to show no effort badge, so that nothing is invented for me.
20. As a walker, I want a save icon at the top of the form, so that the usual save needs no scrolling.
21. As a walker, I want a Save button after the optional fields, so that I save where I finish filling them.
22. As a walker, I want Save refused only when the name is empty, and told why, so that I know what is missing.
23. As a walker, I want the sport still asked above the name, so that the suggested name keeps following it.
24. As a walker, I want the free text called Description, so that it reads as what the outing was and matches the trail's.
25. As a walker looking at a trail, I want each of its activities to show its description under its name, so that I recall each outing at a glance.
26. As a walker, I want that description cut to two lines, so that one long text does not push the others off the card.
27. As a walker, I want a tap on that description to open the activity, as a tap on the row does, so that there is no dead zone.
28. As a walker looking at an activity linked to a trail, I want the same list with the same descriptions, so that the family reads the same from either card.
29. As a walker updating the app, I want every activity I had still there with its track, its effort and its text, so that an update never costs a hike.
30. As a walker whose update is interrupted, I want the activities as they were before it, so that a half-done change never leaves a broken table.
31. As a walker whose data holds a value this version does not know, I want the activity shown without that value, so that one odd value never breaks a list.
32. As a walker, I want an option the app later retires still shown on my old activities, so that history is not rewritten.
33. As the owner reading the debug log, I want a feature turned on or off logged, so that a field report says what the app was showing.
34. As an agent running a device check, I want to save a recording with no effort from the command line, so that a check covers the optional path.
35. As an agent adding a field later, I want to add one entry to the registry and one nullable column, so that the form, the badges and the storage follow.
36. As an agent adding a feature later, I want to add one entry to one list, so that the Features page and the switch follow.
37. As an agent, I want a test that fails when a feature lacks a name, an icon or a description, so that the Features page never shows a blank row.
38. As an agent, I want a test that fails when a registry field has no matching column, so that a field cannot ship without its storage.
39. As an agent changing the schema, I want a test that replays every migration over real rows, so that a migration is proven before it reaches the owner's phone.
40. As an agent, I want the migrated tables compared to the schema, so that a schema change without its migration goes red.
41. As the agent building T-157, I want the registry to accept an input that is not a chip selector and a value that is not an enum, so that a star rating is one more entry.
42. As the agent building T-160 and T-162, I want each feature to say whether it is on through one function, so that sections and figures follow the same switch as fields.

## Implementation Decisions

### The feature list

- **One list, in its own module**, depending on nothing of the app but the icon set's type. Each
  feature is a typed object: a stable code, its name, its icon, its one-line description, whether it
  has a switch, whether it starts on, and its outputs.
- **Seven features are declared here**, those whose outputs exist today: Time, Distance, Pace,
  Elevation, Ahead, Effort, Description. Time and Distance have no switch. All seven start on. The
  six others of the thirteen settled in T-132 (Splits, Kcal, Rating, Weather, People, Tags) are
  added by the work that builds them.
- **Outputs.** The only output kind in this work is a field. Effort and Description each declare
  one. Sections and figures are added as output kinds by T-160 and T-162, which then give Pace,
  Elevation and Ahead their outputs.
- **A row shows a switch when its feature has a switch and declares at least one output.** In this
  work that is Effort and Description. Pace, Elevation and Ahead are listed, as Time and Distance
  are, with no switch until the work that wires their sections and figures: a switch that changes
  nothing is a dead control. The rule is a pure function of the feature, tested on both branches.
- **Whether a feature is on** is one pure function of the feature and the stored switches: a
  feature with no switch is on; otherwise the stored choice, else its default. Fields, and later
  sections and figures, ask this function and nothing else.

### The switches

- The preferences store holds the switches beside pace or speed per sport, in the same shape: a
  map from feature code to on or off that **holds only the features whose state differs from their
  default**. Turning a feature back to its default removes its entry.
- Hydration keeps only entries whose code is a feature with a switch and whose value is a boolean;
  anything else is dropped. A failed hydration leaves the defaults, as it does for the rest of the
  store, and is logged by the store's existing handler.
- Turning a feature on or off writes one `info` line to the debug log with the feature's code and
  its new state.

### The Features page

- Settings gains a **Features** row that opens the page. The Settings page becomes scrollable.
- The page is a flat list in the feature list's order. Each row: the feature's icon, its name, its
  description as a subtitle in the secondary colour, and the switch as its trailing control when
  the rule above gives it one. No chevron in this work: a chevron is for a feature with its own
  page, and Kcal, People and Tags bring theirs.
- A line at the top says the cards and the pill are arranged from the card's Edit.
- The Settings row component is extended, not forked: an optional subtitle, and a trailing control
  that is the chevron of a navigating row or a switch. A switch row is labelled for accessibility by
  its feature's name and exposes its state.
- The switch takes the app's own colours, its thumb and its track both, on and off, in both schemes,
  and slides when it changes, as a platform switch does. The owner found the first build's switch
  oddly coloured and not animating (2026-12-08).
- The look follows the Cashew app the owner showed: rows of icon, title, grey subtitle and trailing
  control. Group headings and editable lists are not needed by a flat list of seven and are not
  built.

### The field registry

- **One registry, in its own module**, an ordered list. Each field: a stable code, the feature it
  belongs to, the activity column that stores it and that column's type, its label, its input on
  the save form, and how its value shows.
- **Two entries**: effort (text column, an enum input from effort's existing enum field, shown as a
  badge) and description (text column, a multiline text input, shown as text). Input and display
  are each a discriminated kind, so T-157's stars are one more kind and not a rewrite.
- **Description is today's `comments`.** The column and the activity's property keep their name; the
  field's label, the feature's name and every user-facing word become "Description".
- **Name and sport are not fields.** They are required, belong to no feature and are never hidden:
  they stay the form's fixed part. The form renders the sport's chips and a registry enum field
  through the same selector, which is all the registry takes over of the sport's wiring.
- **Which fields are asked** is a pure function of the registry and the switches: the fields whose
  feature is on, in the registry's order. **What an activity shows** is a second pure function, of
  the activity and the switches: its badges and its description, a field whose feature is off or
  whose value is absent giving nothing. The card, the list row and the family list read that
  function; none of them reads a switch or names effort itself.
- **Reading a stored enum code** goes through the registry: a code the field does not know reads
  as no value. It never throws and renders nothing. Writing validates the other way: a value that
  is not one of the field's codes is refused where the activity is mapped to its row.
- An option retired later stays in its field's list with a retired mark: hidden from the input,
  still labelled on old activities. No option is retired in this work, so the mark is not built
  here; the registry's shape leaves room for it.

### The save form

- Order: the stats, the sport, the name, then the asked fields in the registry's order, then
  Discard, then **Save** at the very bottom. The hint under a disabled Save says a name is needed.
- **Save is also a save icon at the top**, on the header's line, right of the "Save activity" title:
  the same action, enabled and disabled with the bottom button, labelled for accessibility. The
  owner ruled this on 2026-12-08 after the final check, over the earlier "Save above the optional
  fields": a Save button between the fields looked out of place.
- The form holds one value per asked field, each starting empty. Saving passes the name, the sport
  and the fields' values; a field not asked, or left empty, is saved as null.
- Save is enabled when the name is not blank and nothing is in flight. No field is required.

### Showing an activity

- The activity's card: its badge row holds the badges the "what an activity shows" function gives,
  then the sport's; its description shows as today when given by that function.
- The activity's list row: its summary leads with the effort badge when there is one, and runs
  without a badge otherwise.
- **In a trail's family list**, on the trail's card and on a linked activity's card, a row shows
  the activity's description under its name, two lines at most, inside the row's pressable area.
  The Activities list does not show it. For this the activity's summary carries the description,
  read with the other summary columns.

### Storage

- `activities.effort` becomes nullable. SQLite cannot drop a not null in place, so the migration
  rebuilds the table: create the new table, copy every row with every column, drop the old one,
  rename. It runs in one transaction; the worker confirms against the installed migrator's source
  that a migration's statements share a transaction, and that no pragma it needs is refused inside
  one. No `CHECK` constraint is added.
- Effort is `Effort | null` through the activity's types, its row mapping, the form's values and
  the check hook.
- The registry names a column by the row's property name, so it does not import the database
  engine and stays outside the persistence seam.

### The check hook

- `record-save` accepts a save with no effort; given one, it still refuses a value that is not an
  effort. The toolkit's `record save <name> [--effort ...]` sends no effort when the option is
  absent, where it sent Easy.

### The migration harness

- Node's built-in SQLite (`node:sqlite`) is the engine, chosen by the owner on 2026-12-08 over a
  dev dependency: it runs under the project's Jest today, installs nothing and compiles nothing.
  CI's Node must be 22.13 or later. This revises T-132's "as a dev dependency".
- The harness reads the migration journal and the SQL files as the app's migrator does, in order,
  split on the statement breakpoint, into an in-memory database. It lives with the database's
  tests, inside the persistence seam.

## Failure modes

- **The stored preferences fail to hydrate**: every feature is at its default, the app opens, the
  store's existing `warn` line is logged. Stored field values are untouched, since a switch never
  writes to an activity.
- **A stored switch names a feature this version does not have, or holds a non-boolean**: the entry
  is dropped at hydration; the other switches are kept.
- **A stored enum code the registry does not know**: the activity reads with no value for that
  field, shows no badge, and every list that holds it renders.
- **The migration fails or the app dies during it**: the transaction rolls back and the table is
  the one before the update; the app shows its existing migration-failure screen and retries at the
  next launch.
- **Saving fails**: the existing alert, the form stays filled, and the `error` line is logged, as
  today.
- **Every switchable feature off**: the save form is the stats, the sport, the name, Save and
  Discard. A card shows the sport's badge alone.
- **A feature turned off while the save form is open**: not reachable, the form and Settings are
  separate screens; the form reads the switches when it mounts.
- **Offline, permission denied, cancel mid-operation**: none. The work touches no network and no
  permission, and a switch is a single synchronous write.

## Testing Decisions

A good test here states a behaviour the walker or the next agent relies on, through a module's
public functions or a component's rendered output and its accessibility labels, and never through
its internals. Pure logic is written test-first.

- **The feature list and the field registry (new, pure).** Every feature has a name, an icon and a
  description, and codes are unique. A feature with no switch is on whatever is stored; a stored
  choice wins over the default. The switch rule: no switch for a feature with none declared, none
  for a feature with no output, one for Effort and Description. The asked fields for each
  combination of the two switches, in order. What an activity shows: effort on with a value, on
  without, off with a value; the same for description. A stored code the field does not know reads
  as no value. Prior art: the sport module's tests.
- **The preferences store (existing).** A toggle stores only the difference from the default; a
  second toggle removes the entry; a write stores the switches beside the rest and nothing more;
  hydration drops an unknown code and a non-boolean; a failed hydration reads the defaults. Prior
  art: the pace-or-speed tests in the same file.
- **The save form (existing render test).** With both features on, the effort chips and the
  description input are present and come after the name, and the Save button comes last. With Effort off,
  no effort chip. Save with a name and no effort calls back with a null effort. A blank name
  disables Save. Prior art: the sport tests in the same file.
- **The activity mapping and repository (existing).** A row with a null effort maps to an activity
  with none; an unknown effort code maps to none and does not throw; an input with no effort maps
  to a null column; a value outside the field's codes is refused on write; the summary carries the
  description. Prior art: the sport and overview-row tests there.
- **The check hook and the toolkit's command line (existing).** `record-save` with no effort saves
  with a null effort; with a bad one it is refused; `record save <name>` with no option sends no
  effort. Prior art: the sport cases of the same tests.
- **The migrations (new, on a real SQLite).** Replays migration 0000 to the newest. Fixture rows
  are inserted at the point just before the rebuild: several activities with efforts, comments,
  null and non-null optional columns, a multi-segment geometry and a linked trail, plus a trail and
  a recording session with points. After the replay every activity is read back with every column
  equal, the track included, and the count is unchanged; a row with a null effort can then be
  inserted. The migrated tables have the columns the schema declares, with their types and their
  nullability. Every registry field has a column of its declared type, nullable, on `activities`.
- **Not unit-tested**: the Features page's look, the card and list row rendering, and the update on
  the phone. They are device criteria of the final check.

**Checks only the user can do:**

- The Features page reads well and is easy to find from Settings.
- The save form feels right with the save icon at the top and Save at the bottom.
- The Features page's switches look right in the app's colours and slide when tapped.

## Out of Scope

- Rating, weather, people, tags: T-157, T-158, T-159.
- Sections, the head, the card's edit mode, figures, and the switches of Pace, Elevation and Ahead:
  T-160, T-161, T-162.
- Kcal, splits, the notification: T-163, T-164, T-165.
- The first-launch picker: T-166.
- Editing a saved activity's fields: T-15. When it comes, a field whose feature is off must keep its
  stored value through an edit.
- A per-sport override of which fields are asked: the reservation below.
- Renaming the `comments` column.

## Further Notes

- **Reservation, from the grilling.** Every save form shows every field whose feature is on,
  whatever the sport: a daily short walk gets the form of a long hike. The save icon at the top
  softens it. A per-sport override is the fix if it hurts.
- **Two readings of T-132 this spec settles**, for the owner to overrule:
  1. T-132 puts a switch on each feature but Time and Distance, and has this piece read only fields.
     Pace, Elevation and Ahead would then carry switches that change nothing until T-160 and T-162.
     Here they are listed without a switch until then.
  2. T-132 says the registry "takes over the sport's wiring where the form reads it". Here the sport
     stays out of the registry (required, no feature); only the selector is shared.
- **Rulings revised**, of the archived spec `2026-11-06-hiking-ux-design`: 4.11 and the
  record-activity spec's "Name and effort are needed". The other rulings T-132 lists (D11, 4.2, D60,
  D62, D63, 4.10) are revised by the pieces that build sections and figures.
- The glossary already holds Feature, Field, Section, Head and Figure (commit of 2026-12-08). The
  device-check skill documents `record save` as saving with effort Easy by default; it is updated
  with the work.
