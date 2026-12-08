# Plan: companions

1. **01: the chip body is shared, and the activities' republish says what it does**. Blocked by: nothing.
2. **02: an activity keeps who was there, picked from the known names' chips**. Blocked by: 01.
3. **03: the chips put the usual company first, and "+" adds a name**. Blocked by: 02.
4. **04: People's row opens the page of companions, to rename, merge and delete**. Blocked by: 02.
5. **05: final check on the phone**. Blocked by: 03, 04, and through them 01 and 02.

## User checks

Each needs the owner's phone with the integrated build installed, and a few companions saved.

- Save a few activities with company, then reach the save form again: the usual company is among
  the first chips, where the thumb expects it.
- Add a new name with "+": typing, the suggestions and Enter feel natural with the phone's keyboard.

The device criteria an agent can confirm are the final check's, Task 05. What the owner does not
confirm before the Close-out is left owed in `docs/device-checks.md`.

## Order and parallelism

- 01 is the prefactor. The names' chips need `EnumChip`'s look without its enum, and the companions
  store needs the activities store's republish under a name that is not a trail's. Doing both first
  keeps 02 to adding.
- 02 is the tracer bullet: every layer at once (migration, registry, repository, store, form, card,
  row, check hook), with the plainest input that works: a chip per known name. Its names come from
  the check hook until 03 brings "+". It is the largest Task; it stays one because each layer is
  only provable through the next.
- 03 and 04 run in parallel after 02 and meet nowhere: 03 changes the form's chips and adds pure
  functions, 04 adds a settings page, the repository's rename, merge and delete, and the store's
  changes. Both add to the named choices module's folder only in separate files.

## Checks on the phone

Only 05 does device work, once, on the integrated build. The update is checked by the count of
activities noted before the new build is installed; migration 0012 adds tables and rebuilds
nothing, so the risk is small.

## Risk

- **The merge** is the one change that rewrites links. Its guards: the pair's unique index, proven
  on a real SQLite by the replay test; the statements in one transaction, proven with mocks; the
  merge done on the phone in the final check. No test runs the repository on a real database (the
  owner's ruling, 2026-12-08).
- **The links kind** is the registry's first field stored outside `activities`. If 02 finds that
  the registry's column-shaped types cannot take it without casts, it stops and says so rather than
  widening a type to make it fit.
