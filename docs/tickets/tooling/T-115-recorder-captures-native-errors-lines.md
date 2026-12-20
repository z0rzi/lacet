---
category: enhancement
size: M
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-11-15
from: "[[2026-11-15-app-log-capture-design]]"
blocked_by: []
---
# T-115: native errors still live only in logcat's buffer, which rotates in under a minute

**Severity** (before the migration): minor.

The recorder keeps only the debug-log mirror's lines (`-s ReactNativeJS`, `OnFootLog`). `devcheck
native-errors` still reads logcat itself (`tools/device-check/nativeErrors.ts:18`), and at the
phone's default 256 KiB buffer that holds about 45 s, so a Mapbox source or layer error, an RNMBX
error or a FATAL crash at launch is gone by the time a check reads it a minute later. The capture
spec set this aside as a follow-up. Recording the tags `native-errors` reads (`Mapbox`, `RNMBX*`,
`ReactNativeJS` errors, `AndroidRuntime`) beside the mirror would make both commands views of one
capture; `-s` takes no wildcard, so `RNMBX*` needs another filter (the app's uid, or a tag list).

**Triage, 2026-12-10.** T-170 (native-errors loses the process start) reads the same logcat by `--pid`; reading from the capture may make it moot.

**Triage, 2026-12-20.** T-170 is merged here (owner): its cause, found on the phone, is this Ticket's. `main`
reached back 2.5 minutes while `system` reached 42, so a read of both looked as long as the second, and
`start not in logcat` meant that the errors of the launch were out of reach too. The figures are in T-170.

## Brief

**Summary:** The recorder keeps the native error lines beside the debug-log mirror, so `native-errors` reads a whole check, not logcat's last 45 s.

**Current behaviour:** the recorder records only `-s ReactNativeJS` (the `OnFootLog` mirror). `devcheck native-errors` reads logcat itself, and the phone's default 256 KiB buffer holds about 45 s, so a launch-time Mapbox, RNMBX or FATAL error is gone when a check reads it a minute later.

**Desired behaviour:** the recorder also keeps the lines `native-errors` classifies (`Mapbox`, `RNMBX*` tags, `ReactNativeJS` errors, `AndroidRuntime`), and `native-errors` reads them from the capture when one is running, falling back to logcat otherwise. `-s` takes no wildcard, so `RNMBX*` needs another filter (the app's uid, or an explicit tag list); the agent picks one and says why in the code.

**Key interfaces:**
- `recorderLogcat` (`tools/device-check/capture.ts`)
- `reportNativeErrors` (`tools/device-check/nativeErrors.ts`)

**Acceptance criteria:**
- [ ] The recorder's logcat command keeps the four kinds of lines (test on the command built and on the filter)
- [ ] `native-errors` with a capture running reports an error logged minutes earlier (test on a fixture capture)
- [ ] Without a capture, it reads logcat as today
- [ ] Its first line says from when its read holds the app's lines; a read that does not reach the process's start says so, in place of `no native errors` alone
- [ ] `docs/` or the device-check skill text describing `native-errors` says where it reads from
- [ ] `npm run verify` green

**Out of scope:**
- The classification itself (T-114)
