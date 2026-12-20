---
status: done
blocked_by: [01]
---
# 03: a raw adb command goes through the toolkit

**What to build:** `devcheck --as k7 adb shell am crash …` checks the code, then runs the toolkit's pinned adb with the
arguments as given.

- [x] Without a valid code, nothing is sent to adb and the refusal is the one every command gives
- [x] Arguments reach adb unchanged, quotes, spaces and leading dashes included
- [x] The command gives adb's output and exit code
- [x] A `do` list refuses it, with its reason
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, decided by the agent: `adb` starts the recorder first, as every command that reaches the phone does; a recorder that cannot start fails the command before adb runs. Undo: `startsTheRecorder` in the `adb` entry, `appCommands.ts`.
- 2026-12-19, decided by the agent: stopping `devcheck adb` stops its adb, so it does not go on under the next agent. Undo: the two signal handlers in `rawAdb.ts`.
- 2026-12-19, decided by the agent: a phone lost while adb runs gives adb's own error and exit code, not `phone gone`; one already away at the start still gives `phone gone`. Undo: `rawAdb.ts`.
