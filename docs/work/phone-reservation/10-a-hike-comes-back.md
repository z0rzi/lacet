---
status: done
blocked_by: [07]
---
# 10: a hike left on a copy comes back

**What to build:** A copy thrown away is kept seven days. `devcheck recover` lists the activities found only there, and
`devcheck recover <n>` adds one to the owner's data.

- [x] The list gives each activity's name, distance and the copy's day, and leaves out those the owner's side has, matched by start and end
- [x] Adding one brings its track, fields and companions, and its trail's link when the owner still has that trail; no other row changes (tested on real SQLite)
- [x] Adding the same one twice adds it once
- [x] Every copy is kept, and each is deleted at the first launch seven days after it was thrown away
- [x] A kept copy of an older schema is brought up to date before it is read; one of a newer build is listed with the reason it cannot be read
- [x] It is refused while the phone is reserved, while the owner records, and on the copy
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, from Task 05: a kept copy is a folder `check-copies/kept-<ms>` or `kept-<ms>-owner`. A recording that could not be saved at the way back stays there as a session with its points, not as an activity.
- 2026-12-19, from Task 08: every hook is classed in `hooks.test.ts`, "the side of the data each hook works on": `recover` joins it as the one write that runs on the owner's side.
- 2026-12-19, from Tasks 06 and 09: a copy's folder also holds `owners-packs.json` and, once the owner took the phone back, `owners-since`. The list of offline maps left to remove is not in it, so deleting a kept copy loses none of it.
- 2026-12-19, from Task 09: a screen recording holds the app on the copy with `owner` published, so the side the app runs on is `openedSide`, not the published one.
- 2026-12-19, decided by the agent: a number `recover` gives names the same activity for good, kept in `~/.local/state/on-foot-device-check/`, so a list that moved never adds the wrong one. Undo: `recoverNumbers.ts`.
- 2026-12-19, decided by the agent: a kept copy is read and brought up to date in memory, its file left as it is. Undo: `reading` in `keptActivities.ts`.
- 2026-12-19, decided by the agent: a copy whose last migration the installed build does not know, another branch's included, is refused as a newer one is. Undo: `requireKnownSchema` in `keptActivities.ts`.
- 2026-12-19, decided by the agent: the trail's link comes back only when the owner's trail has the same id and creation time, since both sides can give out one id. Undo: `sameTrail` in `keptActivities.ts`.
- 2026-12-19, decided by the agent: `recover` runs during the owner's ten minutes and while agents queue; a holder or a recording refuses it. Undo: `recover.ts`.
- 2026-12-19, decided by the agent: a recording that could not be saved on the way back is named in the list and cannot be added; it goes with its copy after seven days. Undo: `unsavedRecording` in `keptActivities.ts`.
- 2026-12-19, decided by the agent: the copies are read one hook call each, so the list does not depend on how many are kept.
