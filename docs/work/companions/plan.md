# Plan: companions

1. **01: the chip body and the actions-menu hook are shared, and the repository runs on a real SQLite in Jest**. Blocked by: nothing.
2. **02: an activity keeps its companions, stored through a named-links pair**. Blocked by: 01.
3. **03: People is a feature, and the card and the rows show who was there**. Blocked by: 02.
4. **04: the save form asks who was there, as chips with "+"**. Blocked by: 03.
5. **05: People's row opens the page of companions, to rename, merge and delete**. Blocked by: 03.
6. **06: final check on the phone**. Blocked by: 04, 05, and through them 01 to 03.

## User checks

Each needs the owner's phone with the integrated build installed, and a few companions saved.

- Save a few activities with company, then reach the save form again: the usual company is among
  the first chips, where the thumb expects it.
- Add a new name with "+": typing, the suggestions and Enter feel natural with the phone's keyboard.

The device criteria an agent can confirm are the final check's, Task 06. What the owner does not
confirm before the Close-out is left owed in `docs/device-checks.md`.

## Order and parallelism

- 01 is the prefactor. Each piece has a consumer today, so none is an export waiting for a user:
  the chip body serves `EnumChip`, the shared menu hook serves the two existing ones, the renamed
  republish serves the trails store, and the real-SQLite harness proves one existing save. They
  make 02 to 05 additions.
- 02 is storage alone, provable without a screen: the real-SQLite harness and the check hook are
  its consumers. Cutting storage apart from display and form (the review of 2026-12-08) keeps 02 in
  one context and stops a throwaway "chip per known name" input from being built and undone.
- 03 gives the field its feature and its display. It comes before 04 and 05 because both need the
  People feature entry (the form asks the field while it is on; the page is the feature's page).
- 04 and 05 run in parallel and meet nowhere in the code: 04 changes the save form and adds pure
  functions; 05 adds a settings page, the repository's rename, merge and delete, and the delete
  guard. Both add files to the named choices module's folder, never the same one.

## Checks on the phone

Only 06 does device work, once, on the integrated build. Migration 0012 adds tables and rebuilds
nothing, so the count of activities noted before the update is the whole update check. 06 also
settles the runtime questions the tests cannot: Hermes's case folding and normalisation, the
keyboard over the two text boxes, the Features row's two nodes, the sort of accented names.

## Risk

- **The merge** is the one change that rewrites links. Its guards: the pair's unique index, the
  `rename` that decides inside its transaction, the `merge` that refuses an id into itself, all
  proven on a real SQLite in Jest through the repository's own code (the owner's ruling at the
  review, 2026-12-08), then once on the phone.
- **The registry's links kind** is its first field outside `activities`. 02 types it as a union on
  storage; the trap is the cast that ends `readFieldValues`, which would let a missing `people`
  through as `undefined`. 02's criteria name it.
- **The real-SQLite harness is not the phone's engine**: `node:sqlite` opens with foreign keys on,
  the phone's with them off. The schema declares none, so the two agree; 01's comment keeps the
  next agent from declaring one unawares.
- **The owner's companions are real people's names.** Device checks create, merge and delete only
  `DEVCHECK` companions, and a database snapshot is handled as the trails' are (02, 05).
