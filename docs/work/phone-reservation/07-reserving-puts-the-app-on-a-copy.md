---
status: done
blocked_by: [01, 05]
---
# 07: reserving puts the app on a copy, releasing takes it back

**What to build:** `reserve` cleans what the last holder left, makes a new copy and returns once the app says it is on it.
`release` takes the app back. Nobody reserves while the owner records. Commands that drive the app, write to
it or move the position are refused when the app is not on the copy. With a build that cannot make a copy,
`reserve` says so and `build` ends by making it.

- [x] After a holder left without a release, the next `reserve` stops the mock, the reader and the recorder, throws the copy away, and keeps the capture in that holder's evidence folder
- [x] It does so from what the phone says, with no reservation left on the computer
- [x] When the copy cannot be made, the phone is freed and the cause printed
- [x] `reserve` is refused while the owner records or is paused, and when the recording cannot be read; the first in the queue waits for its end
- [x] Each registry entry that needs the copy is refused off the copy, before anything is sent to the phone
- [x] With a build that knows no copies, `state`, `labels`, `build` and `adb` run and the others name `build`
- [x] `build` deletes the published side before installing, and leaves the app on a copy
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, decided by the agent, from Task 01: the cleaning at `reserve` also stops the commands a closed session left running (a walk, a build), whose process ids are in the holder's `running` list. Without it they go on under the next agent.
- 2026-12-19, from Task 03, read in the code and not reproduced: `build` does not pass a stop on to its `npx expo run:android` child, so stopping the process id in `running` alone may leave an install going. Stopping a build left behind has to end that child too.
- 2026-12-19, from Task 05: `side.json` in the hook folder holds `{ side: 'owner'|'copy', since, recording, ownerTookBackAt }`. Times are the phone's clock in milliseconds, so read `date +%s%3N` in the same shell line. `recording: null` means the database did not open.
- 2026-12-19, from Task 05: the file is written in place, so read it again when the text is empty or cut. After `make-copy`, wait for `side: 'copy'`, which only the restarted app says; `owner` is said as soon as the copy is thrown away, before the restart.
- 2026-12-19, from Task 06: `make-copy` can fail with "the offline maps cannot be listed: ...": `reserve` prints that cause as it is.
- 2026-12-19, decided by the agent: a recording live on a check copy does not keep the phone from being reserved. Nothing tells the owner's from a check's there, and refusing would block every agent after a crash. It is saved on the kept copy, where `recover` finds it. Undo: `ownersRecording` in `appSide.ts`.
- 2026-12-19, decided by the agent: `walk stop` runs off the copy, so the phone can always leave the fake position; `stage-gpx` needs the copy. Undo: their `needs` in `writeCommands.ts`.
- 2026-12-19, decided by the agent: `release` no longer deletes the DEVCHECK items, since throwing the copy away does. Undo: `CLEANING` in `release.ts`.
- 2026-12-19, decided by the agent: the `state` hook publishes the side again, or a failed build would leave none published. Undo: `state` in `hooks.ts`.
- 2026-12-19, decided by the agent: while `reserve` makes the phone ready, the reservation lasts as long as that command, even with its session closed. Undo: `preparing` in `reservation.ts`.
- 2026-12-19, decided by the agent: the first in the queue keeps its place when the phone drops or the owner starts recording during the hand-over. Undo: the `catch` in `queue`, `reservation.ts`.
- 2026-12-19, known gaps: an owner's database that does not open has `reserve` refused every time, as the recording cannot be read; a paused recording of the owner's is not seen on a build that knows no copies.
- 2026-12-19, from the whole-branch review, decided by the agent: `build` is refused while the owner records, and stops when they start; a recording that cannot be read refuses it at the start and does not stop one under way. Undo: `ownerStartedRecording` in `appSide.ts`, `whyStopped` in `build.ts`.
- 2026-12-19, from the whole-branch review, decided by the agent: `build` keeps the copy in place only when this reservation made it, told by its `since`; another one is thrown away and kept for `recover`. Undo: the `own` argument of `putOnCopy` in `appSide.ts`.
- 2026-12-19, from the whole-branch review, decided by the agent: every touch and key is sent only while the app is on the copy, tested in the same shell line; a gesture is never sent twice. Undo: `sendOnCopy.ts`.
- 2026-12-19, known gaps: a finger held by `tap --hold` or `drag --hold` as the owner taps stays down until the hold ends; a recording the owner starts in the last 15 s before an install can still be closed.
