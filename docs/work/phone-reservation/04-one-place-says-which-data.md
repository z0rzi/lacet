---
status: done
blocked_by: []
---
# 04: one place says which data the app opens

**What to build:** A prefactor with no visible change. The database and the storage of every stored setting ask one place
which side of the data to open, before either is read, in a background start too. The only answer today is
the owner's data. The choice is loaded through a require guarded by the check-hooks flag; without the flag
there is no choice to make. The architecture gate holds the list of guarded entries.

- [x] The database client, both persisted stores and the agent-session mark read their side from the same place
- [x] With the flag unset, the owner's database and the settings' present keys are opened, with no call to the guarded code
- [x] The side is known before the database opens in a headless start, held by the existing headless-entry gate
- [x] The gate accepts each listed guarded entry, and fails on an unlisted one, on an import, and on another condition
- [x] Existing data and settings open as before
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, decided by the agent: AsyncStorage is a registered seam, `settings-storage`, confined to `src/data/settings/`. Undo: its entry in `seams.ts` and its row in `seams.md`.
- 2026-12-19, decided by the agent: a side is a database name and a key mapping in the same AsyncStorage, not a second store. Undo: `DataSide` in `sides.ts` and `settingsStorage.ts`.
