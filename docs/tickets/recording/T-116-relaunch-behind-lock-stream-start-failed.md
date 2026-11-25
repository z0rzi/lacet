---
category: bug
size: S
triage: needs-investigation
priority: later
origin: agent
filed: 2026-11-15
from: "[[2026-11-14-recording-survives-process-death-design]]"
blocked_by: [T-101]
---
# T-116: a relaunch run at the unlock fails to start capture once, then recovers

**Severity** (before the migration): investigate.

Seen once, in the process-death device check of 2026-11-15 (release build of `ffcba43`, mock walk,
`.scratch/device-checks/2026-11-15/item04/debuglog-capture.txt`). The app was opened at 19:19 while
the phone was locked: logcat shows `Running "main"` at once, but the relaunch ran only at the unlock,
11 minutes later. In the debug log, all at 19:30:07: `launch cold start` (`runtimeAgeMs` 1282166),
`launch detected an interruption {"from":"19:16","to":"19:30"}`, `capture stream start failed
{"errorClass":"Error"}`, `launch launch action resume`, then `capture recovery re-issued the stream`
and `capture stream live`. Deliveries went on afterwards.

The failure comes from `issueStream` (`src/recording/recordingController.ts:45`), called by
`resumeAfterProcessDeath` to restart capture. `errorClass` gives only `Error`, so the native cause is
not known. One guess, not checked: Android refuses to start the foreground service while the
activity is not yet in front. The recovery path covered it this time; a failure the recovery does
not catch would leave the recording without a live stream.

## Triage Notes

> *Comment written by an AI agent.*

Arbitrage utilisateur 15/11 → `needs-info`. Ticket à investiguer. On attend une reproduction : ouvrir
l'app derrière le verrou pendant un enregistrement, déverrouiller, et lire le message natif de
l'erreur dans logcat (T-101 donnerait le code dans le journal).

## Investigation (2026-11-24), from the source, no device run

**Path:** `resumeAfterProcessDeath` → `issueStreamIfAvailable` → `issueStream` →
`startBackgroundTracking` (location port) → `Location.startLocationUpdatesAsync` → expo-location's
`LocationModule.startLocationUpdatesAsync` (Kotlin).

**Likely cause:** expo-location's own guard. With a foreground service requested, the start throws
`ForegroundServiceStartNotAllowedException` (code `ERR_FOREGROUND_SERVICE_START_NOT_ALLOWED`) when
`AppForegroundedSingleton.isForegrounded` is false. That flag is process-wide, false by default,
and set only by `OnActivityEntersForeground`, posted from expo-modules-core's
`AppContext.onHostResume`. The recovery's start, in the same second, succeeded, so the flag flipped
within milliseconds: the relaunch ran inside the unlock's resume, just before Expo's listener. The
guard throws before `registerTask`, so nothing was registered and only the foreground service was
missing (no notification, killable, throttled); the restored task's request explains why
deliveries went on.

**Ruled out:** no location grant (the recovery's start succeeded with the same grants; foreground
access is checked first); background grant without a foreground service (one is always asked);
manifest foreground-service permissions (static, and a later start worked); task registration
errors (they would persist); Android 14's location-type service without while-in-use (thrown from
`startForeground` after the promise resolved: a crash, not a rejection). Android 12's own
background-start refusal is guarded by the same flag and would reach JS as `ERR_UNEXPECTED`.

**The recovery:** the phase effect in `useRecordingStream` (queued behind the relaunch's turn, the
likely trigger here), an `AppState` change to active, focus, or the Retry button re-issue the
stream. Two cases it does not fix alone: the flag still false while JS's AppState is already active
(the stream stays faulted, "Not recording location" with Retry, visible); a failure while not
active (the stream reads `stopped`, no warning, fixed on the next `active`). The process-death spec
does not name a refused relaunch start among its failure modes.

**Still unknown:** the code on the failure (T-101 puts it in the log), why the JS side waited 11
minutes for the unlock (paused timers until `onHostResume`, or an unlaid surface), and the AppState
at the failure, which the log does not record. The Triage Notes' logcat plan does not work on a
release build: Expo logs no rejected async function outside debug builds.

**Where the next dig starts**, once T-101 has landed, on a release build with mock GPS: start a
recording; kill the process as the 2026-11-15 check did, so a headless host starts from
deliveries; lock the phone; open the app while locked (`am start` of the main activity); wait a
minute or more; unlock; read the code on `capture stream start failed` in the debug log. Beside it,
`logcat -b events` (`wm_on_resume_called`) for the resume time, and `dumpsys activity services` for
the foreground service before and after the recovery. Fix options for then: skip the start while
the app is not active and let the `active` recovery issue it (the `app-behind` precedent), and log
`appActive` with the failure, an expected refusal at `warn`.

