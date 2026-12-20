---
status: done
blocked_by: [04]
---
# 05: the app works on a check copy, and goes back

**What to build:** Two check hooks: one makes a whole copy of the database and the stored settings and restarts the app on
it, the other takes the app back to the owner's data and turns the copy into a kept copy. The app publishes
its side, whether a recording is live and when the owner took the phone back, where adb reads it without
waking the app. `state` gives the side too.

- [x] The copy holds every table and every stored setting, the last camera included (tested on real SQLite)
- [x] Making the copy is refused while a recording is live, a paused one included
- [x] The mark is set only once the copy is whole; a copy with no mark is never opened, and the next copy deletes it
- [x] A failure while copying leaves the app on the owner's data, with no copy left and its cause in the hook's reply
- [x] After writes on the copy and the way back, the owner's database and settings are unchanged
- [x] A recording live on the copy at the way back is stopped and saved on the copy as an activity, under the save form's default name
- [x] The published side changes with each change of side, and is written again at each launch
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, from Task 04: `settingsStorage.entries()` lists every stored key whatever the side, so with two sides a `snapshot` on the copy would list the owner's settings too. It needs a listing per side, and a way to write to the side that is not open.
- 2026-12-19, from Task 04: `chosenSide()` stays synchronous. Another file of `src/checkHooks/` or the native module loaded from it needs an entry in `dataLayerReach.ts`.
- 2026-12-19, decided by the agent: `side.json` gives times on the phone's clock, not the duration the spec names, since a duration in a file goes stale. The toolkit turns one into a duration by reading `date +%s%3N` in the same shell line. Undo: `publishedSide.ts`.
- 2026-12-19, decided by the agent: a live recording that cannot be saved does not stop the way back. The reply says why, and its session and track stay in the kept copy. Undo: `goBack.ts`.
- 2026-12-19, decided by the agent: the hooks are mounted beside the database error screen too, where only `go-back` runs. Undo: the error branch in `app/_layout.tsx`.
- 2026-12-19, decided by the agent: a restart that fails after `make-copy` throws the copy away. Undo: `restart.ts`.
- 2026-12-19, decided by the agent: the copy's settings sit in the same store under the prefix `check-copy:`, and stay after the way back until the next copy clears them. Undo: `COPY_SETTING_KEYS` in `checkCopies.ts`.
