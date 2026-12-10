---
date: 2026-12-08
closes: [T-158]
---
# An activity records who was there, picked from chips

From T-158, piece 3 of 10 of the features work cut from T-132 (owner's grilling, 2026-12-07 and
2026-12-08), and its scan of 2026-12-08: the names to tap are **chips**, never pills, the
glossary's **Pill** being the map's status strip. Revised after `/challenge-plan` (2026-12-08):
the owner's rulings of that review are marked *(owner, review)*. Terms are the glossary's:
**Feature**, **Field**, **Companion**, **Card** (detail card), **Section**, **Sport**. ADR 0005
holds: a sport is settings, never a branch.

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
  field registry (`2026-12-08-feature-list`). People is one more field, and the registry's first
  whose values are not an `activities` column. The registry stays the one path: T-134 filters on
  "people, tags" through it, and the switch, the form's order and the display all come from it. A
  second path for People beside the registry was considered and rejected for that reason.
- **Chips to tap**: `EnumChip`, `EnumSelector`, `EnumMultiSelector` draw chips of a fixed enum. The
  names are not an enum, so their chips are a new component that takes `EnumChip`'s look: a chip
  body (border, fill when selected, label, icon, pressable) is extracted from `EnumChip`, and both
  draw through it. No second chip style is written.
- **A table that several entities share, passed as a parameter**: `overviewTable.ts`, whose
  functions take the table (`trails` or `activities`) they work on. The link operations take a
  **named-links pair** (a names table and its join table to activities) the same way: companions
  are its first pair, T-159's tags its second, and nothing is copied *(owner, review)*. One
  generic names table with a kind column was considered and rejected: it reverses T-158's and
  T-159's own-table wording for no gain the parameter does not already give.
- **What else T-159 reuses**: the chips component, the ordering and matching functions and the
  page of names take names, uses and callbacks, never a companion. T-159 is their second user.
- **A feature in the Features list**: one more entry. Its row is the first with a switch **and** a
  page: `SettingsRow` gains that trailing kind, not a fork.
- **A list page with an empty message**: `ListScreen`. The page of names renders through it.
- **A row of a list with an actions menu**: `EntityListItem` with `ActionsMenu`, as the trails' and
  activities' rows. The two existing action-menu hooks (`useActivityActionsMenu`,
  `useTrailActionsMenu`) are already two copies of one shape; the page of names would be the third,
  so this work extracts their shared state hook and the three use it.
- **Text input in a bottom sheet**: none yet. `ModalSheet` holds it, with gorhom's
  `BottomSheetTextInput`, which the sheet needs to follow the keyboard.
- **A confirmed destructive action**: the `Alert` of `useDeleteActivity` (a title and the item
  between double quotes), then a toast; the companion's merge and delete take the same form, which
  the device-check delete guard reads.
- **A store that follows another's changes**: `useSelectedActivity` follows the activities store's
  `version`. The companions store does the same.
- **The activities store's republish after an outside change**: `publishTrailDeleted`, called by
  the trails store. The companions store becomes its second caller, so it is renamed for what it
  does and its comment rewritten.
- **A summary line on an activity's row**: `EntitySummary`'s `lines`. The "with ..." line is one
  more line, on the activity's row only.
- **The device-check guards**: `DEVCHECK `-named items, the hook's cleanup and the delete-dialog
  guard. Companions join them as a third kind of item *(owner, review)*.
- **A test on a real database**: the migration replay harness, on `node:sqlite`. It is extracted
  into a test helper, and gains a second use: the repository run on the migrated database through
  drizzle's own expo-sqlite driver *(owner, review, revising the earlier "mocks only")*.

## User Stories

1. As a walker, I want the save form to ask who was there, so that the activity remembers my company.
2. As a walker, I want the names as chips to tap, so that saying who was there takes one tap per person.
3. As a walker, I want the names I used last at the front, so that today's company, usually last time's, is right there.
4. As a walker, I want a person I walk with often near the front even when I did not see them last time, so that regular company stays one tap away.
5. As a walker who went out with someone new, I want their name among the first chips on my next save, so that I can pick them again at once.
6. As a walker with many companions, I want at most ten chips shown, so that the form stays short.
7. As a walker, I want a friend I see every few months still offered while there is room, so that I do not retype them.
8. As a walker, I want the chips in the same order from one save to the next when nothing changed, so that my thumb learns where they are.
9. As a walker, I want a chip I selected to stay shown even if it falls outside the ten, so that I always see who I picked.
10. As a walker, I want a tap on a selected chip to unselect it, so that a wrong tap is undone with another.
11. As a walker, I want a "+" chip after the names, so that I can add someone not yet known.
12. As a walker, I want "+" to become a text box in place, so that I type without leaving the form.
13. As a walker typing a name, I want the known names suggested, so that I do not create "Ana" twice as "Anna".
14. As a walker, I want Enter to add the name already selected, so that adding and picking is one gesture.
15. As a walker who types a known name in another case, or one I just added, I want that chip selected, so that "ana" and "Ana" stay one person.
16. As a walker who presses Enter on an empty box, I want nothing to happen, so that no blank companion appears.
17. As a walker who discards the activity, I want the names I added there not kept, so that a discarded outing leaves nothing behind.
18. As a walker, I want the activity's card to list who was there under its own label, so that the company is not read as part of the description.
19. As a walker scanning a list, I want "with Ana, Ben +2" on the row, so that I see the company without opening the activity.
20. As a walker, I want an activity with nobody recorded to show no company line and no list, so that nothing empty takes room.
21. As a walker who turns People off, I want the chips, the card's list and the row's line gone, so that a feature I do not use takes no room.
22. As a walker who turns People back on, I want the company I recorded shown again, so that the switch is safe to try.
23. As a walker, I want People's row in Features to open the list of my companions while its switch still works, so that I manage them where the feature lives.
24. As a walker, I want each companion shown with the number of activities they were on, so that I know who matters before renaming or deleting.
25. As a walker, I want to rename a companion, so that a typo is fixed everywhere at once.
26. As a walker who renames "ana" to "Ana", I want the same companion with the new spelling, so that fixing a capital never merges or deletes anything.
27. As a walker who renames "Anna" to "Ana" while "Ana" exists, I want to be asked to merge them, so that two entries for one person become one.
28. As a walker who merges two companions, I want every activity that had either to have the one left, once, so that nobody is counted twice on an outing.
29. As a walker, I want to delete a companion after being told how many activities it leaves, so that I know what I remove.
30. As a walker who deletes a companion, I want the activities kept, without that name, so that deleting a person never deletes an outing.
31. As a walker who deletes an activity, from a list or from the map, I want its company forgotten with it and the counts right, so that the People page never lies.
32. As a walker updating the app, I want every activity I had still there, so that an update never costs a hike.
33. As a walker whose save fails, I want no companion created and the form still filled, so that I can retry without duplicates.
34. As a walker whose rename, merge or delete fails, I want to be told and the list unchanged, so that I never wonder what was applied.
35. As a walker who has no companion yet, I want the form to show "+" alone, and the page to say there is no one yet, so that neither looks broken.
36. As the owner reading the debug log, I want a companion's rename, merge and delete logged without the name, so that a field report says what happened and no name leaves the phone.
37. As the owner, I want a device check never to create, rename, merge or delete one of my real companions, so that checks leave my people alone.
38. As an agent running a device check, I want to save a recording with `DEVCHECK` companions from the command line, and have cleanup remove them, so that a check sets up company and leaves nothing.
39. As the agent building T-159, I want the chips, their ordering, the page of names and the link operations to take a named-links pair or plain names, so that tags reuse them and nothing is copied.
40. As the agent building T-144, I want each activity to carry its companions, so that each companion's pace can be read from their outings.
41. As the agent building T-160, I want who was there to be one component of the activity's card, so that it becomes a section whole.

## Implementation Decisions

### The People feature

- One more entry in the feature list, after Description: code `people`, name "People", a people
  icon, a line saying it records who was there when you save, a switch, on at the start, its output
  the field `people`, and a page.
- `SettingsRow` gains a trailing kind for a feature with a page: the row is pressable and opens the
  page, labelled "Open People"; the switch is its sibling, not inside the pressable, labelled
  "People" and exposing its state; a chevron sits between them. Two controls, two labels, for
  TalkBack and for a device check's taps. The page stays reachable with People off.

### Storage

- Migration 0012 adds two tables and three indexes, no rebuild (checked with drizzle-kit 0.31 in
  scratch during the review):
  - **`companions`**: `id`, `name` (as typed, trimmed), `name_key` (unique index).
  - **`activity_companions`**: `activity_id`, `companion_id`, **no `id` column** (drizzle's
    insert ... select requires the selected columns to equal the table's), a unique index on the
    pair, an index on `companion_id`. A unique index, not a composite primary key, so the migration
    test's column checks hold.
- No foreign keys, as the rest of the schema; expo-sqlite opens with them off. Every delete removes
  its links in the same transaction, as a trail's delete clears its activities' links.
- **The matching key** of a name: trimmed, Unicode-normalised to NFC, lower-cased in JavaScript.
  SQLite's `lower()` and `NOCASE` fold ASCII only and the phone's SQLite has no ICU, so the key is
  computed in the app, not in SQL; an expression index or generated column was rejected for that.
- **The link operations take a named-links pair** (the names table and its join table), as the
  overview functions take their table. Companions are the one pair in this work.
- **Saving an activity** with names, inside the save's one synchronous transaction: the names are
  merged by key (the first spelling kept); those with no row of their key are inserted
  (`onConflictDoNothing`); the ids of every name are read by key; the links are inserted with
  `onConflictDoNothing`. With no names, no insert is issued (drizzle refuses an empty values list).
  A name is never stored before its activity: a discarded recording leaves no companion.
- **Deleting an activity** deletes its links and itself in one transaction (today a single delete).
  The companions stay, at zero activities if it was their only one.
- **Renaming** is `rename(pair, id, name)`, decided inside its transaction from the new name's key:
  no row holds it, or this same id does → the name (and key) are updated, so a case-only rename
  keeps the companion; another id holds it → nothing is written and the answer is that id. The
  form then asks to merge.
- **Merging** is `merge(pair, fromId, intoId)`, refused when the two ids are equal. In one
  transaction: the links of `fromId` are copied to `intoId` with insert ... select ... where,
  ignoring a pair that exists; the links of `fromId` are deleted; then `fromId` itself. The
  companion merged into keeps its spelling.
- **Deleting** a companion deletes its links and itself in one transaction.
- **Reading**: the overview rows read every activity's names in one join query, grouped in the
  mapping; `getActivity` reads its own. Names are sorted by their key with `localeCompare`.

### The field registry

The storage part's field becomes a union on its storage:

- `{ storage: 'column', column, columnType, value }`: effort and description, as today.
- `{ storage: 'links', pair }`: people, `pair` naming the named-links pair.

Its values split the same way. `FieldValues` is the column fields' values keyed by column, as
today, plus the links fields' values keyed by the field's code: `people: readonly string[]`,
empty when none. `byColumn`, `writeFieldValues` and `FieldColumns` are typed over the column fields
only, so a links field cannot reach an `activities` column. `readFieldValues` no longer ends on a
cast that would let a missing `people` through: the links values are passed in by the data layer
and typed, and the column values read as today. Every `Activity` and `ActivitySummary` fixture in
the tests gains `people`.

The presentation part ties each input and display kind to its storage, so an impossible pair does
not type-check: a column field has an `enum` or `text` input and a `badge` or `description`
display; a links field has a `names` input and a `names` display. The form's state is the field
values by kind (a string or none for a column field, a list of names for a links field), not
`StoredFields`; `FieldControl` is a union of `{ input, value, onChange }` per kind.

`activityShows` takes the activity's field values and returns, beside the badges and the
description, the names and the row's line ("with A, B +n": two names at most, then the count of
the others). A links field whose feature is off, or with no name, gives nothing.

**Where a names input finds its choices**: one mapping, outside the registry, from a named-links
pair to its store (companions → the companions store). The form asks that mapping; it never names
the companions store itself.

### The named choices module

Pure, knows names and their uses and nothing of companions:

- **The matching key** (above).
- **What a typed name means**, against the known names **and the current selection**: nothing
  (blank), a name already there (same key: its spelling, selected), or a new name (trimmed). So
  "Zoé" added with "+" then "zoé" typed selects the first and adds nothing.
- **The chips to show**, from each known name's activity start dates, the selected names and now
  (the saved activity is not stored yet, so the window ends now):
  1. the 3 names used most recently;
  2. then the names by uses in the last 60 days, descending;
  3. then the rest, so names unused for 60 days still fill the room *(owner, review)*;

  steps 2 and 3 order by uses in the window, then last use, then key: the order is total, and the
  chips do not shuffle after a group outing whose names share a date. 10 at most; then every
  selected name not among them, a selected new name counting as known with no use.

### The save form

- Under the asked fields in the registry's order, People's field: the label "Who was there", the
  chips wrapping as the enum chips do, then "+". A tap on a chip selects or unselects it.
- "+" becomes a focused text box in place, with the known names whose key starts with the typed key
  suggested under it (a tap on one selects it). Enter applies what the typed name means; the box
  turns back into "+".
- The form holds the selected names, one per key; saving passes them as the field's value. A field
  not asked (People off) is saved with no names.

### The names' chips and the page of names

- **The chips component** takes the names to show, the selection, the suggestions and the
  callbacks (toggle, add). It draws through the chip body extracted from `EnumChip`. The chip body
  takes `accessibilityState`, as the chip does today, so the existing tests that find the outermost
  pressable with a label still find a chip.
- **The page of names** takes a list of names with their counts and the callbacks (rename, delete),
  through `ListScreen`. Each row: an `EntityListItem` with a people icon, the name, "n activities",
  its actions menu (Rename, Delete), and a tap on the row opening the same menu. Sorted by key.
  Empty: "No one yet. Add people when you save an activity."
- **Rename** opens a `ModalSheet` with the name in a `BottomSheetTextInput` and a Rename button,
  disabled while the trimmed name is blank or unchanged. When `rename` answers that another
  companion holds the name, an Alert asks: title "Merge companion", message `Merge "Anna" into
  "Ana"? Every activity with "Anna" will list "Ana".`, Merge or Cancel.
- **Delete** asks: title "Delete companion", message `Delete "Ana"? "Ana" is removed from 4
  activities. The activities are kept.`, Delete or Cancel. A toast confirms each change, or says it
  failed.
- The People page is a settings route, titled "People".

### Showing an activity

- **The card**: a "Who was there" component, its own label and a people icon, listing the names,
  right after the description. T-160 makes it a section whole.
- **The row**: in the Activities list, the lists over the map and a trail's family list, the
  "with ..." line is one more summary line of `EntitySummary`.

### The stores

- The companions store holds, per companion, its id, name, count and the start dates of its
  activities (a few thousand numbers at most), read from the repository; the window stays in the
  tested pure code rather than in SQL.
- It **reloads whenever the activities store's `version` changes**: a save, an activity's delete
  from any screen, a trail's delete and the republish all bump it. It imports the activities store;
  the activities store never imports it, so the `cycles` gate holds.
- After its own rename, merge or delete it calls the activities store's republish, and reloads
  through the version like every other change. A failed load keeps the previous list.
- Each change logs one `info` line in the `settings` area with the companion's id and, for a merge
  or delete, the count of activities touched. **No name is logged.**

### The check hook and the device-check toolkit

- `record-save` accepts an optional list of names, each refused unless it is `DEVCHECK `-named;
  the toolkit's `record save` gains a repeatable `--with <name>`. With none, no companions.
- The hook's cleanup deletes every `DEVCHECK` companion after the activities, through the same
  delete as the People page (repository, then the store's republish), as trails and activities
  are cleaned, so the companions store never lists a deleted one *(agent, review, 2026-12-09)*.
- The rename sheet quotes the name it renames, and the device-check toolkit refuses `tap Rename`
  on it when the quoted name or the typed one is not `DEVCHECK `-named *(agent, review,
  2026-12-09)*.
- The device-check delete guard knows the "Delete companion" and "Merge companion" dialogs: it
  refuses to confirm one whose quoted name is not `DEVCHECK `-named (a merge: either name).
- The device-check skill's command table, its write rules and its privacy rules name companions:
  a snapshot of the database holds real people's names and is handled as the trails' are.

## Failure modes

- **Saving fails**: the transaction rolls back, so neither the activity, its links nor a new
  companion is stored; the existing alert, the form stays filled with its selection, the existing
  `error` line.
- **The same name twice in one save** (typed in two cases, or `--with Ana --with ana`): merged by
  key in the form and again in the repository; one companion, one link.
- **A rename, merge or delete fails**: its transaction rolls back; a toast says it could not be
  done; the list is as before; an `error` line is logged with the error's class.
- **The companions store's list is stale** (a failed load): a rename onto a name it does not know
  is still decided in the transaction, so it asks to merge rather than failing on the unique index.
- **The companions store's load fails**: the form shows the names already selected and "+", and a
  new name can still be added (the save matches it against the table by key, so no duplicate is
  stored); the page keeps its previous list or its empty message. A `warn` line is logged.
- **A typed name that is blank**: nothing happens. **A rename to a blank or unchanged name**: the
  Rename button is disabled. **A merge of a companion into itself**: refused by `merge`.
- **The walker leaves the "+" box without Enter**: the box turns back into "+", the text dropped.
- **Cancel on the merge or delete confirmation**: nothing changes.
- **A link to a companion that no longer exists**: not reachable, since every delete removes the
  links in its transaction; were one read, the join drops it and the activity shows the others.
- **People off**: no chips, no card component, no row line; the stored links are untouched, and the
  page still works.
- **The migration fails or the app dies during it**: the transaction rolls back, the existing
  migration-failure screen, retried at the next launch.
- **A device check on the owner's phone**: it creates, merges and deletes only `DEVCHECK`
  companions; its cleanup removes them.
- **A render-time throw in the chips, the card component or the page**: the app has one error
  boundary, at its root, which replaces the app with its fallback; nothing narrower exists for a
  form field or a settings page, and this work adds none. The card component becomes a section in
  T-160, whose throw leaves the rest of the card rendered.
- **Offline, permission denied**: none. The work touches no network and no permission.

## Testing Decisions

A good test here states a behaviour the walker or the next agent relies on, through a module's
public functions or a component's rendered output and accessibility labels, never its internals.
Pure logic is written test-first. The seams, agreed with the owner on 2026-12-08 and revised at the
review:

- **The named choices module (new, pure, test-first).** With 14 names, 10 chips: the 3 last used
  first, then by uses over 60 days, then the names unused for 60 days; a use older than 60 days
  does not count as a use in the window; names sharing a last date and a count come in key order,
  the same on every call; a name used only on the last activity, alone or with two others, is among
  the first three; a selected name outside the 10 is shown; a selected new name is shown. Matching:
  a blank name means nothing; "ana" means "Ana"; "zoé" means a "Zoé" just selected; "Élodie" and
  "élodie" share a key, and a decomposed "É" shares it too. Prior art: the feature list's tests.
- **The feature list and the field registry (existing).** People has a switch and a page;
  `fieldsOn` includes people while it is on; `activityShows` gives the names and the "with" line
  (none, one, two, three gives "+1") and nothing when People is off; `savedFieldValues` gives no
  names when People is off; a column field's helpers never see people. Prior art: the same files.
- **The repository on a real SQLite (new harness).** A test adapter gives drizzle's expo-sqlite
  driver the few synchronous calls it makes (`prepareSync`, `executeSync`,
  `executeForRawResultSync`) over `node:sqlite`, on a database the replay helper migrated; the
  repository's real code runs on it. It proves: a save with names stores them and their links; a
  save with "Ana" and "ana" stores one companion and one link; a save with no names issues no
  insert; a save that throws after the links stores nothing; deleting an activity removes its
  links and keeps the companions; a case-only rename keeps the companion and its links; a rename
  onto another's name writes nothing and answers that id; a merge leaves each activity that had
  either with the one left, once, and the other gone; a merge into itself is refused; a delete
  removes the companion and its links and keeps the activities; the overview rows carry each
  activity's names, sorted. The node:sqlite database opens with foreign keys on and the phone's
  with them off; the schema declares none, so the difference does not reach these tests, and the
  helper says so.
- **The migrations (existing, real SQLite).** Replays to 0012 over the existing fixture rows, which
  survive; the two tables have their columns and indexes; a duplicate pair and a duplicate key are
  refused. The check that every registry field has its column covers the column fields only.
- **The save form (existing render test).** With People on, the chips and "+" render under "Who
  was there"; a tap selects; "+", a new name and Enter add it selected; an existing name in another
  case selects the existing chip; the same new name typed twice gives one chip; Save calls back
  with the names; with People off, no chip. The effort and sport chip tests pass unchanged through
  the chip body. Prior art: the same file.
- **The activity row (existing render test).** "with Ana, Ben +2" for four names, "with Ana" for
  one, no line for none or with People off.
- **The page of names and the Features row (new and existing render tests).** Each name with its
  count; a rename answered "taken" asks to merge; Delete asks with the count; Cancel changes
  nothing; the People row has a switch labelled "People" and a pressable labelled "Open People".
- **The check hook, the toolkit and the delete guard (existing).** `record-save` with `DEVCHECK`
  names saves them and refuses any other; cleanup deletes `DEVCHECK` companions;
  `record save --with` sends each; the delete guard refuses a "Delete companion" or "Merge
  companion" dialog quoting a name that is not `DEVCHECK`.
- **Not unit-tested**: how the chips wrap and look, the text boxes with the keyboard open, the card
  component's look, the page's look. They are device criteria of the final check.

**Checks only the user can do:**

- The chips read well and feel quick: the usual company is where the thumb expects it.
- Adding a name with "+" and the suggestions feels natural with the phone's keyboard.

**Runtime checks the final check owes** (an agent can do them on the phone):

- Hermes lower-cases accented letters and normalises: a name typed "ÉLODIE" selects "Élodie".
- The rename sheet's text box stays above the keyboard; the "+" box's suggestions are visible with
  the keyboard open.
- The Features page's People row dumps as two nodes, "Open People" and the "People" switch.
- Names sort as the tests sort them: "Élodie" among the E's.

## Out of Scope

- A pace number per companion, choosing company in the start sheet: T-144. The activity carries
  names, not ids; if T-144 keeps a number per companion, it keys it by the companion's id so a
  rename does not orphan it (a note for T-144's grilling).
- Filtering by companion: T-134.
- Tags: T-159, which adds a second named-links pair and reuses the chips, the ordering, the page of
  names and the link operations.
- The card's sections: T-160. "Who was there" sits after the description until then.
- Editing a saved activity's companions: T-15.
- A companion's own page, photo or contact link.
- An error boundary narrower than the app's root.

## Further Notes

- **Decided in this spec, for the owner to overrule:** a name added with "+" is stored at the save,
  not on Enter; names show sorted by key on the card, the row and the page; a merge keeps the
  spelling of the companion merged into; companion changes log in the `settings` area.
- **Rejected at the review:** a second form and display path for People beside the registry (T-134
  would need a special case); one generic names table with a kind column (reverses the Tickets'
  wording; the named-links parameter gives the reuse); an expression index or generated column for
  the key (SQLite folds ASCII only); a reload of the companions store wired into the activities
  store's save (an import cycle, and an activity's delete would not reach it).
- **The scratch evidence of the review** (drizzle-kit's generated 0012, the driver over
  `node:sqlite`, the merge's SQL) is not kept; the worker regenerates the migration with the
  project's drizzle-kit.
