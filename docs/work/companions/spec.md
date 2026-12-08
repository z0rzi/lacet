---
date: 2026-12-08
closes: [T-158]
---
# An activity records who was there, picked from chips

From T-158, piece 3 of 10 of the features work cut from T-132 (owner's grilling, 2026-12-07 and
2026-12-08), and its scan of 2026-12-08: the names to tap are **chips**, never pills, the
glossary's **Pill** being the map's status strip. Terms are the glossary's: **Feature**, **Field**,
**Companion**, **Card** (detail card), **Section**, **Sport**. ADR 0005 holds: a sport is settings,
never a branch.

## Problem Statement

The walker often goes out with other people, and an activity keeps no trace of it. A month later
"the ridge walk with Ana" cannot be found or recalled as such. T-144 (the learned moving time) also
needs to know who was on each outing, and nothing records it.

## Solution

A **People** feature, on at the start. The save form asks "Who was there" as wrapping chips, one
name each: the names the walker uses most, ordered so the usual company is one tap away, and a "+"
chip to add a new name in place. The saved activity's card lists who was there, and its row in a
list reads "with Ana, Ben +2". From the Features page, the People row opens a page of the walker's
companions with how many activities each has, where a companion is renamed (merged when the new name
is another companion's) or deleted.

Turning People off hides the chips, the card's list and the row's line; what was stored is kept and
comes back when People is turned on again.

## Existing shape

- **A field of the save form, asked while its feature is on**: effort and description, through the
  field registry (`2026-12-08-feature-list`). People is one more field. It is the registry's first
  field whose values are not an `activities` column: the registry's storage part gains a second
  storage kind, *links*, beside *column*, and its input and display each gain a *names* kind. No
  path is written for People beside the registry.
- **Chips to tap**: `EnumChip`, `EnumSelector`, `EnumMultiSelector` draw chips of a fixed enum. The
  names are not an enum (they are the walker's, they grow), so the names' chips are a new component,
  but they take `EnumChip`'s look: a shared chip body (border, fill when selected, label, pressable)
  is extracted from `EnumChip`, and both draw through it. No second chip style is written.
- **What T-159 reuses**: the chips component, the ordering function and the page of names take
  names, uses and callbacks, never a companion; they know nothing of People. T-159 (tags) is their
  second user and extracts what the data layer shares then. The data layer here is the companions'
  own: two tables and their repository.
- **A feature in the Features list**: one more entry, as Effort and Description are. Its row is the
  first to carry a switch **and** a page: `SettingsRow` is extended with that trailing kind, not
  forked.
- **A row of the page of names**: `EntityListItem` with an icon, the name as title, the count as
  its summary line, and its actions menu (`ActionsMenu`) for Rename and Delete, as the trails' and
  activities' rows have.
- **Renaming in a sheet**: `ModalSheet` with a `FormTextInput`, as the app's other sheets hold
  their controls.
- **A confirmed destructive action**: the `Alert` confirmation of `useDeleteActivity`, then a
  toast; the same for a companion's delete and merge.
- **A store that republishes the activities after an outside change**: the trails store calls the
  activities store's `publishTrailDeleted` after a trail delete. The companions store does the same
  after a rename, a merge or a delete; the method is renamed to say what it is, a republish after a
  change made elsewhere, and both callers use it.
- **A summary line on an activity's row**: `EntitySummary`'s `lines`. The "with ..." line is one
  more line, on the activity's row only.

## User Stories

1. As a walker, I want the save form to ask who was there, so that the activity remembers my company.
2. As a walker, I want the names as chips to tap, so that saying who was there takes one tap per person.
3. As a walker, I want the names I used last at the front, so that today's company, usually last time's, is right there.
4. As a walker, I want a person I walk with often near the front even when I did not see them last time, so that regular company stays one tap away.
5. As a walker who went out once with someone new, I want that name among the first three on my next save, so that I can pick them again at once.
6. As a walker with many companions, I want at most ten chips shown, so that the form stays short.
7. As a walker, I want a chip I selected to stay shown even if it falls outside the ten, so that I always see who I picked.
8. As a walker, I want a tap on a selected chip to unselect it, so that a wrong tap is undone with another.
9. As a walker, I want a "+" chip after the names, so that I can add someone not yet known.
10. As a walker, I want "+" to become a text box in place, so that I type without leaving the form.
11. As a walker typing a name, I want the known names suggested, so that I do not create "Ana" twice as "Anna".
12. As a walker, I want Enter to add the name already selected, so that adding and picking is one gesture.
13. As a walker who types a known name in another case, I want that companion selected, so that "ana" and "Ana" stay one person.
14. As a walker who presses Enter on an empty box, I want nothing to happen, so that no blank companion appears.
15. As a walker who discards the activity, I want the names I added there not kept, so that a discarded outing leaves nothing behind.
16. As a walker, I want the activity's card to list who was there, so that I recall the company with the outing.
17. As a walker scanning a list, I want "with Ana, Ben +2" on the row, so that I see the company without opening the activity.
18. As a walker, I want an activity with nobody recorded to show no company line and no list, so that nothing empty takes room.
19. As a walker who turns People off, I want the chips, the card's list and the row's line gone, so that a feature I do not use takes no room.
20. As a walker who turns People back on, I want the company I recorded shown again, so that the switch is safe to try.
21. As a walker, I want People's row in Features to open the list of my companions, so that I manage them where the feature lives.
22. As a walker, I want each companion shown with the number of activities they were on, so that I know who matters before renaming or deleting.
23. As a walker, I want to rename a companion, so that a typo is fixed everywhere at once.
24. As a walker who renames "Anna" to "Ana" while "Ana" exists, I want to be asked to merge them, so that two entries for one person become one.
25. As a walker who merges two companions, I want every activity that had either to have the one left, once, so that nobody is counted twice on an outing.
26. As a walker, I want to delete a companion after being told how many activities it leaves, so that I know what I remove.
27. As a walker who deletes a companion, I want the activities kept, without that name, so that deleting a person never deletes an outing.
28. As a walker who deletes an activity, I want its company forgotten with it and the companions kept, so that the others' counts stay right.
29. As a walker updating the app, I want every activity I had still there, so that an update never costs a hike.
30. As a walker whose save fails, I want no companion created and the form still filled, so that I can retry without duplicates.
31. As a walker whose rename, merge or delete fails, I want to be told and the list unchanged, so that I never wonder what was applied.
32. As a walker who has no companion yet, I want the form to show "+" alone, and the page to say there is no one yet, so that neither looks broken.
33. As the owner reading the debug log, I want a companion's rename, merge and delete logged without the name, so that a field report says what happened and no name leaves the phone.
34. As an agent running a device check, I want to save a recording with companions from the command line, so that a check can set up company without tapping.
35. As the agent building T-159, I want the chips, their ordering and the page of names to take names and callbacks, so that tags reuse them and nothing is copied.
36. As the agent building T-144, I want each activity to carry its companions, so that each companion's pace can be read from their outings.
37. As the agent building T-160, I want who was there to be one block of the activity's card, so that it becomes a section without being taken apart.

## Implementation Decisions

### The People feature

- One more entry in the feature list, after Description: code `people`, name "People", a people
  icon, a line saying it records who was there when you save, a switch, on at the start, its output
  the field `people`. Its row's switch shows by the existing rule (a switch and an output).
- The feature declares that it has a page. A row whose feature has a page opens it on a tap of the
  row, and keeps its switch at its end: `SettingsRow` gains that trailing kind (a switch, with the
  row pressable and a chevron before the switch). The page stays reachable with People off.

### Storage

- Migration 0012 adds two tables, no rebuild:
  - **`companions`**: id, `name` (as typed, trimmed), `name_key` (the name's matching key), unique
    index on `name_key`.
  - **`activity_companions`**: `activity_id`, `companion_id`, a unique index on the pair, an index
    on `companion_id`.
- No foreign keys, as the rest of the schema: every delete removes its links in the same
  transaction, as a trail's delete clears its activities' links today.
- **The matching key** of a name is the name trimmed and lower-cased in JavaScript, which lower-cases
  accented letters SQLite's `NOCASE` leaves alone. One pure function, used by the form's matching
  and by every write.
- **Saving an activity** with companions, in the save's one transaction: each name with no
  companion of its key is inserted, then the links. A name is never stored before its activity:
  a discarded recording leaves no companion.
- **Deleting an activity** deletes its links in its transaction. The companions stay, at zero
  activities if it was their only one.
- **Renaming** a companion to a name whose key is free updates its name and key. To a key held by
  another companion, it is a **merge**: in one transaction, the renamed one's links are copied to
  the other with insert-or-ignore on the pair's unique index, then its links and itself are deleted.
  The other companion keeps its own spelling. A rename that changes only the case keeps the same
  companion and stores the new spelling.
- **Deleting** a companion deletes its links and itself in one transaction.

### The field registry

- The storage part gains a second storage kind. A field is stored either in an `activities`
  **column** (effort, description, as today) or as **links**: a list of names kept in a table pair
  the data layer owns. `people` is the first links field. Its values, in `FieldValues`, are the
  names (`readonly string[]`, empty when none), under the field's own key.
- `writeFieldValues` and the row mapping keep handling column fields only; the links fields' values
  are handed to the repository apart, which writes and reads them. The migration test's check that
  every registry field has its column covers column fields; a links field's tables are checked by
  their own assertions.
- The presentation part gains a **names** input and a **names** display. The names display gives
  what the card lists (the names) and the row's line ("with A, B +n": two names at most, then the
  count of the others). `activityShows` returns them beside the badges and the description; a links
  field whose feature is off, or that has no name, gives nothing.
- The names an activity carries are in alphabetical order, case ignored, wherever they show.

### The named choices module

A module of its own, pure, that knows names and their uses and nothing of companions:

- **The matching key** (above), and **what a typed name means** against the known names: nothing
  (blank), an existing name (same key, the existing spelling), or a new name (trimmed).
- **The chips to show**, from each known name's activity start dates, the selected names and now:
  the 3 used most recently first, then the most used over the last 60 days, ties to the most
  recent, 10 at most; then every selected name not among them, so a selection always shows. A
  selected new name not yet stored counts as known, with no use.

### The save form

- Under the asked fields in the registry's order, People's field: the label "Who was there", the
  chips wrapping as the enum chips do, then "+". A tap on a chip selects or unselects it.
- "+" becomes a text box in place, focused, with the known names whose key starts with the typed
  key suggested under it (a tap on one selects it). Enter applies what the typed name means: an
  existing name is selected, a new one is added selected, a blank one does nothing; the box turns
  back into "+".
- The form holds the selected names; saving passes them as the field's value. A field not asked
  (People off) is saved with no names.
- The known names and their uses come from a **companions store**, loaded when the form and the
  page mount, and reloaded after the store's own changes. A failed load leaves the store as it was.

### The names' chips and the page of names

- **The chips component** takes the names to show, the selection, the suggestions source and the
  callbacks (toggle, add). It draws through the chip body extracted from `EnumChip`, in the field's
  colour; nothing in it names companions.
- **The page of names** takes a list of names with their counts and the callbacks (rename, delete).
  Each row: an `EntityListItem` with a person icon, the name, "n activities", and its actions menu,
  Rename and Delete. Sorted alphabetically, case ignored. Empty: "No one yet. Add people when you
  save an activity."
- **Rename** opens a `ModalSheet` with the name in a text box and a Rename button, disabled while
  blank or unchanged. A new name matching another companion asks first: "Merge Anna into Ana? Every
  activity with Anna will list Ana." Merge or Cancel.
- **Delete** asks: "Delete Ana? Ana is removed from 4 activities. The activities are kept." Delete
  or Cancel. A toast confirms each change, or says it failed.
- The People page is a settings route, titled "People", rendering the page of names with the
  companions store's list.

### Showing an activity

- **The card**: a "Who was there" block lists the names, right after the description, with the
  description's look. It is one block of the card, so T-160 makes it a section whole.
- **The row**: in the Activities list and the lists over the map, the "with ..." line is one more
  summary line of `EntitySummary`, after the others. In a trail's family list too.
- The activity summary carries the names: the overview rows read the links of every activity in a
  second query and the mapping groups them by activity; `getActivity` reads the activity's own.

### The stores

- The companions store holds the companions with their counts and the start dates of their
  activities, read from the repository.
- After a rename, a merge or a delete, it reloads its list and republishes the activities through
  the activities store's republish (today's `publishTrailDeleted`, renamed for what it does; the
  trails store keeps calling it). A save already reloads the activities; it reloads the companions
  store too.
- Each change logs one `info` line in its area with the companion's id and, for a delete or merge,
  the count of activities touched. **No name is logged**, as no coordinate is.

### The check hook

- `record-save` accepts an optional list of names; the toolkit's `record save` gains a repeatable
  `--with <name>`. With none, the activity has no companions.

## Failure modes

- **Saving fails**: the transaction rolls back, so neither the activity, its links nor a new
  companion is stored; the existing alert, the form stays filled with its selection, the existing
  `error` line.
- **A rename, merge or delete fails**: its transaction rolls back; a toast says it could not be
  done; the list is as before; an `error` line is logged with the error's class.
- **The companions store's load fails**: the form shows the names already selected and "+", and a
  new name can still be added (it is matched against what is loaded, and the save's transaction
  matches it against the table by key, so no duplicate is stored); the page shows the existing
  refresh-failure toast and its previous list or its empty message. A `warn` line is logged.
- **A typed name that is blank**: nothing happens. **A typed name that exists in another case**:
  that companion is selected; no duplicate is ever stored, the unique key making it structural.
- **A rename to a blank name**: the Rename button is disabled.
- **The walker leaves the "+" box without Enter**: the box turns back into "+", the text dropped.
- **Cancel on the merge or delete confirmation**: nothing changes.
- **A link to a companion that no longer exists**: not reachable, since every delete removes the
  links in its transaction; were one read, the join drops it and the activity shows the others.
- **People off**: no chips, no card block, no row line; the stored links are untouched, and the
  page still works.
- **The migration fails or the app dies during it**: the transaction rolls back, the existing
  migration-failure screen, retried at the next launch.
- **Offline, permission denied**: none. The work touches no network and no permission.
- **A render-time throw in the chips or the page**: the screen's existing error boundary, as for the
  rest of the form and of Settings.

## Testing Decisions

A good test here states a behaviour the walker or the next agent relies on, through a module's
public functions or a component's rendered output and accessibility labels, never its internals.
Pure logic is written test-first. The seams, agreed with the owner on 2026-12-08:

- **The named choices module (new, pure, test-first).** With 14 names, 10 chips: the 3 last used
  first, then by uses over 60 days, ties to the most recent; a use older than 60 days does not
  count; a name used once, on the last activity, is among the first three; a selected name outside
  the 10 is shown; a selected new name is shown. Matching: a blank name means nothing, "ana" means
  "Ana", "Élodie" and "élodie" share a key, a new name is trimmed. Prior art: the feature list's
  tests.
- **The feature list and the field registry (existing).** People is a feature with a switch, on at
  the start, with a page; `fieldsOn` includes people while it is on; `activityShows` gives the names
  and the "with" line (none, one, two, three gives "+1") and nothing when People is off;
  `savedFieldValues` gives no names when People is off. Prior art: the same files.
- **The migrations (existing, real SQLite).** Replays to 0012 over the existing fixture rows, which
  survive; the two tables have their columns and indexes; inserting the same pair twice is refused;
  two companions with the same key are refused. Prior art: the same file.
- **The repository (existing, mocked drizzle).** The save inserts the new companions and the links
  inside its transaction; the overview rows carry each activity's names, sorted; deleting an
  activity deletes its links in its transaction; rename, merge (insert-or-ignore, then delete) and
  delete each run in one transaction. Prior art: the same file.
- **The save form (existing render test).** With People on, the chips and "+" render under "Who
  was there"; a tap selects; "+", a new name and Enter add it selected; an existing name in another
  case selects the existing chip; Save calls back with the names; with People off, no chip. Prior
  art: the same file's effort tests.
- **The activity row (existing render test).** "with Ana, Ben +2" for four names, "with Ana" for
  one, no line for none or with People off. Prior art: the same file.
- **The page of names (new render test).** Each name with its count; Rename to another's name asks
  to merge; Delete asks with the count; Cancel changes nothing. Prior art: `FeatureList`'s test.
- **The check hook and the toolkit's command line (existing).** `record-save` with names saves
  them; `record save --with Ana --with Ben` sends both. Prior art: the effort cases.
- **Not unit-tested**: how the chips wrap and look, the text box's suggestions and keyboard, the
  card's block, the page's look. They are device criteria of the final check.

**Checks only the user can do:**

- The chips read well and feel quick: the usual company is where the thumb expects it.
- Adding a name with "+" and the suggestions feels natural with the phone's keyboard.

## Out of Scope

- A pace number per companion, choosing company in the start sheet: T-144.
- Filtering by companion: T-134.
- Tags: T-159, which reuses the chips, the ordering and the page of names.
- The card's sections: T-160. "Who was there" sits after the description until then.
- Editing a saved activity's companions: T-15.
- A companion's own page, photo or contact link.

## Further Notes

- **Decided here, for the owner to overrule:** a name added with "+" is stored at the save, not on
  Enter, so a discarded recording leaves nothing; names show in alphabetical order on the card and
  the row; a merge keeps the spelling of the companion merged into.
- **Reservation:** merge correctness rests on the pair's unique index, proven on a real SQLite by
  the migration test, and on the repository's statements, proven with mocks; no test runs the
  repository on a real database (the owner's ruling, 2026-12-08). The final check merges two
  companions on the phone.
