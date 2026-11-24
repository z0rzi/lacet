---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-11-15
from: "[[2026-11-15-device-check-speed-rerun]]"
blocked_by: []
---
# T-108: the system's permission screen comes in front for a moment, every permission already granted

**Severity** (before the migration): investigate.

Seen twice on the device on 2026-11-14, with location and notifications already granted and no
dialog shown. `com.google.android.permissioncontroller/…GrantPermissionsActivity` was the resumed
activity for about 2 s after a relaunch that followed an `adb install -r` mid-recording, and for
up to 5 s right after **Start recording**, then left on its own. A later check did not see it after
**Start recording**, so it does not happen every time.

The app asks again whatever it already holds. `useLocationPermission`
(`src/map/useLocationPermission.ts`) calls `requestForegroundAccess` on every map mount, which
calls `Location.requestForegroundPermissionsAsync`. Starting a recording calls
`ensureTrackingNotificationAccess` (`src/recording/notificationAccess.ts`, from
`recordingController.ts:116`), which calls `PermissionsAndroid.request(POST_NOTIFICATIONS)`.
Android can start its permission activity even for a request it grants at once, so On Foot's
activity is paused for that moment. `hasForegroundAccess` already reads the grant without asking.

What is not known: whether the owner ever sees it (the screen is transparent when nothing is
asked), and whether the pause has effects of its own. The debug log's `map app active` and the
`heading watch` off and on that follow app-state changes are where to look. The system's
`lost permission to set exact alarms!` line at the same install is unrelated: the app declares no
exact-alarm permission, and the system writes that line on a package replace.

## Comments

> *Comment written by an AI agent.*

Seen again on 2026-11-15 in the T-95 runtime spike (`.scratch/device-checks/2026-11-15-t95-runtime/`,
release builds of master and of `spike/t95-runtime`): the permission screen flashed briefly on
**every** resume of the app, not now and then. That is consistent with `useLocationPermission`
asking again on each map mount. The owner asked for it to be tracked (2026-11-15).

> *Comment written by an AI agent.*

Seen again on 2026-11-15 in the process-death device check (release build of `ffcba43`,
`.scratch/device-checks/2026-11-15/item04/logcat-full.txt`): `REQUEST_PERMISSIONS` started on
reopens after a process death (18:34:41, twice within 0.1 s, and 18:35:49), with the permission
already granted.

## Brief

**Summary:** The app asks for a permission only when it does not hold it, so the system's permission screen never comes in front when everything is granted.

**Current behaviour:** `useLocationPermission` calls `requestForegroundAccess` on every map mount (every resume, every reopen after a process death), and `ensureTrackingNotificationAccess` calls `requestTrackingNotificationAccess`, a `PermissionsAndroid.request(POST_NOTIFICATIONS)`, on every recording start. Android starts `GrantPermissionsActivity` even for a request it grants at once, so On Foot is paused for up to 5 s (seen 2026-11-14 and 2026-11-15, on every resume in the T-95 spike).

**Desired behaviour:** each permission is read first (`hasForegroundAccess`, and a check for notifications) and requested only when not granted. When it is missing, the request happens as today. The "Notifications are off" toast still shows once per process when the answer is denied.

**Key interfaces:**
- the location port (`src/location/`): a read of the notification grant beside `requestTrackingNotificationAccess`, or that function reading before it asks
- `useLocationPermission`: reads before it asks

**Acceptance criteria:**
- [ ] Test-first: with foreground location granted, a map mount does not call the request. Fails today
- [ ] With notifications granted, a recording start does not request them
- [ ] With either missing, the request is made as today
- [ ] `npm run verify` green
- [ ] **User:** on device, with every permission granted, resume the app and start a recording: no `GrantPermissionsActivity` resumed (`dumpsys activity`), no flash

**Out of scope:**
- Background-location prompting at recording start
