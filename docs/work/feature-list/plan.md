# Plan: feature-list

1. **01: every migration is replayed over real rows in Jest**. Blocked by: nothing.
2. **02: the save form, the card and the list row read an activity's fields from a registry**. Blocked by: nothing.
3. **03: an activity saves without an effort, and Save comes before the optional fields**. Blocked by: 01, 02.
4. **04: Settings has a Features page, and a feature's switch hides its field everywhere**. Blocked by: 03.
5. **05: a trail's list of activities shows each activity's description**. Blocked by: 04.
6. **06: final check on the phone**. Blocked by: 05, and through it 01 to 04.

## User checks

Each needs the owner's phone with the integrated build installed.

- Open Settings, then Features: the page reads well, each feature's line says what it does, and the
  page was easy to find.
- Stop a recording and reach the save form: with Save above Effort and Description, saving feels
  right, and the optional fields are still found when wanted.

The device criteria an agent can confirm are the final check's, Task 06. What the owner does not
confirm before the Close-out is left owed in `docs/device-checks.md`.

## Order and parallelism

- 01 and 02 start at once and meet nowhere: 01 adds a test beside the database, 02 touches the
  form, the card and the list row.
- Both are prefactors. 01 makes 03's table rebuild provable before it reaches the owner's data: it
  is green over migrations 0000 to 0010 first, so when 03 adds the rebuild, a red test can only be
  the rebuild. 02 puts the fields behind one registry with behaviour unchanged, so 03 and 04 each
  change one rule in one place instead of three files each.
- 03, 04 and 05 are serial on purpose. All three change the save form or the activity's rows, and
  each is small: running them one after the other costs less than merging them.
- 02 gives a field no feature, and 04 adds it with the feature list. A field naming a feature that
  no list holds would be an export with no consumer.

## Checks on the phone

Only 06 does device work, once, on the integrated build. The update itself is the one check that
cannot be redone: the count of activities and one known activity are noted before the new build is
installed.

## Risk

- **03's rebuild** is the only step that can lose data. Its guards: 01's replay with fixtures
  inserted just before it, the single transaction (confirmed in the installed migrator's source,
  not assumed), and the count compared on the phone. The owner's activities are not backed up by
  this work; a copy of the database pulled before the final check is cheap insurance.
- **`node:sqlite` is not the phone's SQLite.** The replay proves the SQL and the copy, not the
  phone's engine version. The device criterion on the update covers the rest.
- **Two readings of T-132** are settled in the spec's Further Notes (no switch yet on Pace,
  Elevation and Ahead; the sport stays out of the registry). If the owner overrules the first, 04
  shows three more switches and nothing else changes.
