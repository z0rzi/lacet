---
category: bug
size: S
triage: ready-to-implement
priority:
origin: agent
filed: 2026-11-09
from: "device check of T-74, 2026-11-09"
blocked_by: []
---
# T-84: a relaunch mid-recording does not bring back the last camera

**Severity** (before the migration): should-fix.

Observed, not investigated, in the device check of T-74 (2026-11-09, release build of
`hiking-ux-field` at e6b06c4): the app was killed from Recents mid-recording, the camera free after
"Frame the whole route" over the test trail. On relaunch (`launch cold start`, then `launch action
resume`) the map opened on the mountain view the check session had started on, not on the framing on
screen at the kill. The last camera (IDEA-18, [[2026-11-02-last-camera-design]]) should have brought
back the framing at the kill.

The same check saw the phone's USB drop every few minutes, and the camera may not have been
persisted before the kill. The debug log of the session is the first place to look. This is also
one of the claims owed in `device-checks.md` for the last camera; confirming or ruling it out
settles both.

Seen again by the owner on the hike of 2026-11-08, with a different symptom: recording along a
trail, app swiped from Recents and reopened, the camera reframed to the trail instead of keeping
the last camera. Whether the camera was following or free is not known. A relaunch should never
fit: `pendingFit` is not persisted (`PersistedMapState`, `src/store/mapStore.ts`) and a restored
selection leaves it null (`MapCanvas`), so a fit at relaunch means something called `select` or
`recenter` on the way back. The debug log of that hike is the first place to look for both cases.

The hike's debug log (exported 2026-11-09, not kept in the repo) has four cold starts with
`launch action resume` for session 120 between 17:24:08 and 17:24:33, the only relaunches of the
recording. None logged `persisted launch camera ignored` or a map store hydration failure, so
`launchCamera` (`src/map/launchCamera.ts`) had a usable follow state and last camera. The log
cannot say more: neither the launch camera's choice (follow or restore) nor a fit and what asked
for it is logged. Logging both is the first step.

Seen again in the device check of 2026-11-09 evening (release build of `hiking-ux-field` at
1b6fdcf, mocked GPS): after a relaunch from Recents mid-recording, the map opened on the camera from
before the check session, not on the view shown at the kill. Observation only; the screenshot was
deleted because it showed a real location.

Since 2026-11-11 the debug log records both ([[2026-11-11-field-diagnostics-design]], §2), not yet
seen on a device: every launch writes `map launch camera` with `kind` (`restore` or `follow`),
`mode` and `from`; `select` and `recenter` each write `map fit requested` with `by` and `kind`;
the fit itself writes `map fit fired`. On the next occurrence, read the entries after the last
`launch cold start`. A `launch camera` of `follow` where the camera was free at the kill, or one
with `from: false`, says the follow state or the last camera was not persisted as it stood at the
kill. A `fit requested` after the cold start names what asked for the reframing: `by: select`
means something selected the trail again on the way back, `by: recenter` that the frame control's
action ran. No `fit requested` and a `restore` on a wrong view points at what was saved as the
last camera, not at the launch.

Re-check owed since 2026-11-15 ([[2026-11-14-recording-survives-process-death-design]], Out of
scope). A recording now keeps a JS runtime warm while the app is dead, so a relaunch mid-recording
can open on that runtime (a `cold start` with a large `runtimeAgeMs`) instead of a fresh one; the
observations above predate it. Repeat the kill and relaunch with the camera free and framed, on a
warm runtime, and read `launch camera` and any `fit requested` after the `cold start`.

Reproduced on 2026-11-17 (release build of `9c71917`, agent session along `DEVCHECK owed climb`,
mocked GPS). A swipe from Recents left the process alive (same pid); the reopen logged `cold start`
with `runtimeAgeMs` 1222779, then `launch action held`, and **no `launch camera`** and no `fit
requested`. With the camera free and framed on the route at the kill (`fit requested` `by:
recenter` 2 min before), the map opened on the view of the process's first launch, 55 minutes
earlier, far from the route. Following at the kill, the same: the first frames show that old
view, then the map moves to the user. Cause, read in the source: `MapLaunchGate` decides once per
JS runtime (`launchResolved` in `useMapStore` stays true in a warm runtime), so a new activity's
map mounts on the `startingCamera` the first launch stored (`restoreCamera` / `startFollow`,
`src/store/mapStore.ts`), not on `lastCamera`. The 2026-11-09 observations ("the camera from before
the check session") fit the same cause if those relaunches also found a live process.

## Rulings (owner, 2026-11-18)

- The launch camera is decided each time the app's UI mounts, not once per JS runtime: a relaunch
  onto a live runtime decides again, from the follow state and last camera in memory, exactly as a
  cold launch decides from the hydrated ones. This revises [[2026-11-02-last-camera-design]]
  ("computed once, from the hydrated state, and held for the session"); the fixing commit rewrites
  that line. ADR 0003 is unaffected: it says what the camera restores to, not how often the launch
  decides.
- The fix closes T-84. The hike's symptom (a reframe to the trail at relaunch) is not explained by
  this cause; if it comes back, the `fit requested` entries name what asked for it, and it is filed
  as a new ticket.

## Brief

**Category:** bug
**Summary:** a relaunch onto a live JS runtime opens the map on the first launch's camera, because
the launch camera is decided once per runtime.

**Current behavior:**
A recording keeps the JS runtime alive after the app is swiped from Recents. Reopening it mounts the
app's UI again on that runtime (`launch cold start` with a large `runtimeAgeMs`), but the map
store's `launchResolved` is still true from the runtime's first launch, so `MapLaunchGate` decides
nothing (no `launch camera` entry) and the new map mounts on `startingCamera`, the camera that first
launch started on, possibly an hour old and far from the user. Camera free at the kill: the map
opens there and stays. Following: it opens there, then moves to the user. Reproduced on device
2026-11-17 (above).

**Desired behavior:**
Every mount of the app's UI decides its launch camera through `launchCamera`, the same pure decision
a cold launch uses, and logs `launch camera` with its detail:
- camera free at the kill → `restore` of the last camera the session had (the in-memory
  `lastCamera`, fresher than the persisted one), with its pitch and heading seeded as today;
- following at the kill → `follow` in that mode `from` the last camera;
- no usable last camera → what `launchCamera` returns today for that case.
A cold launch behaves exactly as today, hydration bound and failure paths included. Nothing else
remounts the decision: a screen change, a layer switch or the map's own re-render keeps the camera
where it is.

**Key interfaces:**
- `MapStore.launchResolved` and `MapStore.startingCamera`: today session-only and set once per
  runtime by `restoreCamera` / `startFollow`; they must describe the current UI mount's decision.
  Do not rely on an unmount cleanup alone to reset them: whether React unmounts the old tree when
  Android destroys the activity is not established, so the new mount must decide even when the old
  tree never cleaned up.
- `mergeHydrated` keeps the session's `followMode` and `lastCamera` over a late hydration while
  `launchResolved` is true. A reset of the flag must not let a hydration that is already done, or
  one still pending, overwrite the in-memory follow state and last camera with older persisted ones.
- Also reading `launchResolved`: the root layout hides the splash on it, and the check hooks'
  readiness reports `launch` until it is true. Both should hold for a warm mount: splash hidden and
  hooks ready once that mount's decision is made.
- The comments that say "decided once per session" (the gate, the store's fields) describe the new
  rule.

**Acceptance criteria:**
- [ ] Tests written first: a second mount of the launch on the same store, with `lastCamera` and
      `followMode` changed since the first, decides from the changed values (restore and follow
      cases), and `startingCamera` is the new decision's camera.
- [ ] A test pins that a re-decision never lets persisted state overwrite the in-memory
      `followMode` and `lastCamera`.
- [ ] Existing launch tests (cold launch, hydration timeout, hydration failure, invalid persisted
      camera) pass unchanged.
- [ ] [[2026-11-02-last-camera-design]]'s "computed once … held for the session" line is rewritten
      to the ruling above in the same commit.
- [ ] `npm run verify` green.
- [ ] Device (device-check skill), agent session recording on a `DEVCHECK` trail, release build of
      the fix: swipe from Recents with the process left alive (same pid, `cold start` with a large
      `runtimeAgeMs`), then reopen, for (a) camera free and framed on the route, (b) following.
      Each reopen logs `launch camera` (`restore` for a, `follow` with `from: true` for b) and its
      first frames show the view at the kill, not the first launch's. A cold launch after a real
      process death still restores as before. No `fit requested` after either reopen.

**Out of scope:**
- The hike's reframe-to-the-trail symptom (new ticket if it recurs, per the ruling).
- What the last camera saves and when (`setLastCamera`, ADR 0003).
- The recording's relaunch path (`launch action held|resume|continue`, T-117).
- T-87's North/3D follow change, though it touches the same store.
