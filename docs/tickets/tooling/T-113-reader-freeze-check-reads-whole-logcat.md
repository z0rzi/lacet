---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-11-15
from: "[[2026-11-15-app-log-capture-design]]"
blocked_by: []
---
# T-113: the reader's freeze check reads logcat's whole buffer, past its own timeout on a large buffer

**Severity** (before the migration): should-fix.

`refuseFrozen` (`tools/device-check/reader.ts:118`) runs `logcat -d -b main | grep -F
'io.appium.uiautomator2.server pids:'` (`reader.ts:121`) under `TIMEOUT.logcat`, 15 s
(`tools/device-check/adb.ts:34`). A dump of the whole main buffer scans all of it: with the buffer
at 16 MiB (85 MiB of entries) it took 28 s on the phone on 2026-11-15, so the check times out
whenever the reader is silent, the one moment it runs. The recorder met the same cost and bounds
every read with `-T` (`recorderLogcat`, `tools/device-check/capture.ts`); the freeze it looks for
is recent, so a window of a few minutes holds it.

`native-errors` reads the same buffer by `--pid` (`tools/device-check/nativeErrors.ts:18`) and
scales with it too; the phone's buffer is back at the default 256 KiB since 2026-11-15, which
hides both.

## The start time `native-errors` prints (check-hooks final check, 2026-11-16)

Folded in at filing, as its fix is a line of the same function. `reportNativeErrors` prints the
pid's start from `ps -o STIME=` (`tools/device-check/nativeErrors.ts:17-19`), which on Android is
when the zygote pre-forked the process (the USAP pool), not when On Foot launched in it. The
check-hooks final check's report (part 1, "Other observations"; part 2, "Other observations")
saw `On Foot pid 31672, started 09:30:28` for a process whose first log line is 10:02:26 (`ps`
ELAPSED 32:10), and `pid 5505, started 10:01:12` for one that launched at 10:05:40. Only the
printed time is wrong: the logcat read is filtered by pid. The launch time is the pid's first
logcat line, or the app's own `launch cold start` entry.

## Start time from `launch cold start` (owner, 2026-11-26)

Ruled at the scan of 2026-11-26: the start time comes from the app's `launch cold start` entry
alone. T-115 moves `native-errors` onto the capture, which keeps only `ReactNativeJS` and may
open after the launch, so the pid's first logcat line would not survive it.

## Brief

**Summary:** The reader's freeze check reads only recent logcat, and `native-errors` prints when On Foot really launched.

**Current behaviour:** `refuseFrozen` runs `logcat -d -b main | grep -F '<reader> pids:'` under the 15 s `TIMEOUT.logcat`; a 16 MiB buffer took 28 s on 2026-11-15, so the check times out exactly when it runs (the reader silent). `reportNativeErrors` prints the pid's start from `ps -o STIME=`, which on Android is when the zygote pre-forked the process (USAP pool), up to half an hour before the launch.

**Desired behaviour:** the freeze check reads a bounded recent window (`-T`, as the recorder's `recorderLogcat` does), long enough to hold a recent freeze. The start time printed is the launch, read from the app's `launch cold start` entry.

**Key interfaces:**
- `refuseFrozen` (`tools/device-check/reader.ts`)
- `reportNativeErrors` (`tools/device-check/nativeErrors.ts`)

**Acceptance criteria:**
- [ ] The freeze check's logcat command is bounded by `-T` (test on the command built)
- [ ] The start time printed comes from the app's `launch cold start` entry, not `ps STIME` (test on the pure parse)
- [ ] `npm run verify` green

**Out of scope:**
- `native-errors` reading the capture instead of logcat (T-115)
