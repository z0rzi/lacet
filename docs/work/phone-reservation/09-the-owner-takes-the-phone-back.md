---
status: done
blocked_by: [02, 07]
---
# 09: the owner takes the phone back

**What to build:** On the copy, a small floating tag at the very top of every screen reads "Check copy", with the button
"Back to my data". One tap and the app is on the owner's data. Opening the app unplugged does the same by
itself. The agent is told, and nobody else gets the phone for ten minutes, or while the owner records.

- [x] The tag is drawn on every screen on the copy, never on the owner's side, and changes no layout
- [x] Its button goes back with no confirmation; `tap` refuses that button
- [x] Opening the app unplugged on the copy goes back, from a cold start and from the background; plugged in, or with the battery unreadable, it stays
- [x] With a recording started through the screen live, the app stays on the copy and goes back once it has ended; one a hook started does not hold it
- [x] After the tap, the holder's next command is refused with "the owner took the phone back" before anything reaches the phone, and its code is dead
- [x] `reserve` is refused for ten minutes after the tap, and until the end of a recording the owner starts; the queue resumes after that
- [x] The owner's column of the spec's table is tested
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, from Task 05: `goBackToOwnersData('owner')` is there for the button; nothing calls it yet. The toolkit reads `ownerTookBackAt` in `side.json`.
- 2026-12-19, from Task 05: the check hooks sit inside the root error boundary. A tag that throws there while drawing takes the hooks with it, and the spec counts on the next `reserve` to recover: give the tag a boundary of its own.
- 2026-12-19, from Task 07: the owner's ten minutes go in `ownersRecording` (`appSide.ts`), which `reserve` and `queue` both ask. "The owner took the phone back" has to reach the commands that need the reservation alone too, which do not go through `requireCopy`.
- 2026-12-19, from Task 08: `tap` has no refusal left; the one for "Back to my data" goes in `tools/device-check/tapTarget.ts`.
- 2026-12-19, decided by the agent: an unplugged opening counts as the owner's tap, the ten minutes included. Undo: `'owner'` in `takePhoneBack.ts`.
- 2026-12-19, decided by the agent: as the owner acts, the app itself stops the fake position (Appium Settings' service, through the check-hooks native module), since no computer reaches an unplugged phone. The module's manifest names that package in `<queries>`, so every build carries that line until T-136. Undo: `stopMockPosition`, and `freePhoneFromAgent` in `takePhoneBack.ts`.
- 2026-12-19, decided by the agent: a walk sends a fix only while the app publishes that it is on the copy, tested in the same shell line. It also ends when `side.json` is gone, as when a build starts. Undo: `onlyOnCopy` in `publishedSide.ts`.
- 2026-12-19, decided by the agent: `build` looks every 15 s for the owner's return, stops its install then, and is refused as any command is. A tap in the last 15 s before the install can still see the app close. Undo: `watch` in `build.ts`.
- 2026-12-19, decided by the agent: while the owner's recording holds the app on the copy, the app publishes `owner`, and the phone stays theirs should Android kill the app. A return held by a recording, or begun and not finished, is done at the next opening, plugged in or not. Undo: `ownersSince` in `checkCopies.ts` and `publishedSide.ts`, the first test of `onAppOpened` in `unpluggedOpening.ts`.
- 2026-12-19, decided by the agent: a tap just after an agent's go-back still counts as the owner's. Undo: `markThrownAwayByOwner` in `checkCopies.ts`.
- 2026-12-19, decided by the agent: `tap` also refuses a target whose middle lies under the tag's button. Undo: `underOwnersButton` in `tapTarget.ts`.
- 2026-12-19, decided by the agent: an interrupted agent is told that the owner took the phone back even once another has reserved, where the table would say unknown code. Undo: `holderFor` in `reservation.ts`.
- 2026-12-19, decided by the agent: with a `side.json` that cannot be read, the commands that need the reservation alone still run, so that `state` and `adb` can show why. Undo: `lookAtApp` in `appSide.ts`.
- 2026-12-19, decided by the agent: an agent that waits looks for the owner's tap once a minute at most while the phone is held. Undo: `LOOK_WHILE_HELD_MS` in `reservation.ts`.
- 2026-12-19, decided by the agent: the tag is 26 dp high, its font size fixed, in the theme's colours reversed. Undo: `CheckCopyTag.tsx`.
- 2026-12-19, from the whole-branch review, decided by the agent: the app stops the fake position on every way back, an agent's `release` included. Undo: `stopFakePosition` in `goBack.ts`.
