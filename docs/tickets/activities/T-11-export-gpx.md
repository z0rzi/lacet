---
category: enhancement
size: M
triage: ready-to-implement
priority: later
origin: owner
filed: 2026-10-26
blocked_by: []
---
# T-11: export a GPX file from an activity or a trail

Owner idea. Promoted 2026-11-25: T-124 (Strava upload) builds on its GPX writer.

Today the app only reads GPX, at import (`parseGpx`). An activity's ⋯ menu holds only "Delete
activity"; a trail's holds Navigate to, the offline-map items, Edit and Delete. An activity's
`TrackPoint`s carry a time (`t`) and maybe an elevation; a trail's `GpxPoint`s carry no time, and
the trail also has `waypoints`. `expo-file-system` is installed, `expo-sharing` is not, and React
Native's `Share` cannot send a file on Android.


## Brief

**Summary:** an activity or a trail can be exported as a GPX file, sent through the share sheet
or saved to a folder the walker picks (owner, 2026-11-25: both).

**Current behaviour:** nothing writes GPX; there is no way to get a hike or a trail out of the
app.

**Desired behaviour:** an "Export GPX" item in the activity's ⋯ menu and in the trail's ⋯ menu.
It offers the two routes: the share sheet (Drive, mail, Strava's app…) and saving to a folder
chosen with Android's folder picker. The file is GPX 1.1: one `trk` with one `trkseg` per
segment, the name as `trk/name`, `ele` where known, `time` (ISO 8601, UTC) on an activity's
points, and a trail's waypoints as `wpt`. The file name comes from the entity's name, made safe
for a file system. A cancelled share or picker leaves nothing behind and shows no error; a write
that fails shows a toast and writes the error to the debug log (no coordinates).

**Key interfaces:**
- A pure GPX writer beside `parseGpx`, taking a trail or an activity's geometry and name; a file
  it writes reads back through `parseGpx` to the same segments and waypoints. T-124 reuses it.
- `activityActions` and the trail's action items: gain the export item.
- `expo-sharing`: a new dependency, read at the SDK's versioned docs before use.

**Acceptance criteria:**
- [ ] The writer is TDD'd: segments, elevation present and absent, times on activity points, waypoints, XML escaping of the name
- [ ] A written GPX parsed back with `parseGpx` gives the same segments and waypoints
- [ ] Both ⋯ menus show "Export GPX", which offers share and save to a folder
- [ ] Cancelling the share sheet or the folder picker shows no error
- [ ] A failed write shows a toast and logs an entry with no coordinates
- [ ] Device: an exported activity opens in another app from the share sheet, and one saved to a folder appears there

**Out of scope:**
- The Strava upload (T-124)
- Import of an activity from GPX (T-24)
- Other formats (TCX, FIT)
