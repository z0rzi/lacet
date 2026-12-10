---
category: bug
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-11-09
from: "field notes, hike of 2026-11-08"
blocked_by: []
---
# T-87: the North and 3D buttons turn follow off

Seen by the owner on a hike: pressing North or 3D stops the camera following them; it should keep
following. Not a regression, it has been so since the controls were written (2026-08-19/20):

- 3D: `handleToggle` (`src/map/MapControls.tsx`) calls `disableFollow()` before animating the
  pitch, and so does the vertical tilt drag (`pan`'s `onBegin`).
- North: `northPressed` (`src/store/mapStore.ts`) demotes compass follow to position follow, which
  keeps following; from position follow it sets `followMode: 'off'` and fires the one-shot north
  reset.

Both leave follow because rnmapbox ignores an imperative camera move while following
(`CameraController`, `src/map/provider/types.ts`). rnmapbox's `Camera` also takes `followPitch` and
`followHeading` (`node_modules/@rnmapbox/maps/src/components/Camera.tsx`), a declarative pitch and
heading while following; whether they do this on Android is unchecked. A fix goes through the
map port, not the Mapbox props directly.

## Triage (2026-11-24)

Each bullet above is still true. One more path: North from compass follow demotes to position
follow but keeps the rotated bearing, so the button stays and its second press takes the
position branch, which turns follow off.

rnmapbox 10.3.5 (installed, no patch), `RNMBXCamera._updateViewportState`: every follow prop setter
re-runs `viewport.transitionTo(makeFollowPuckViewportState(...))`, so a change applies live while
following. `followPitch` and `followZoomLevel` work. `followHeading` does not: in the position
(`"normal"`) branch both arms are `Constant(cameraState.bearing)`, so position follow keeps
whatever bearing the camera has. Fixed upstream in 10.3.7 (latest 10.3.19, inside `^10.3.5`).

No design ruling is contradicted: `northPressed` dropping follow was ruled for the technical reason
above (recenter-trail spec), and the north-button spec already calls position follow north-up.
The same 10.3.5 branch disables the puck's bearing on every position-follow apply: a lead for T-89.

**Triage, 2026-12-10.** T-141 (MapLibre) loses the rnmapbox upgrade in the swap; only the port change would survive it.

## Brief

**Summary:** North, the 3D toggle and the tilt drag keep the camera following; position follow is north-up.

**Current behaviour:** the 3D toggle and the vertical tilt drag call `disableFollow()` before changing the pitch. North from position follow sets follow off and fires the one-shot north reset; from compass follow it demotes to position follow, which keeps the rotated bearing on rnmapbox 10.3.5, so a second press turns follow off.

**Desired behaviour:**
- `@rnmapbox/maps` is upgraded to 10.3.7 or later (through `/deps-check`), not patched.
- While following, 3D toggles the pitch and the tilt drag changes it without leaving follow.
- Position follow is north-up: a constant bearing of 0 while following. Starting follow on a rotated map, or from a restored rotated launch camera, snaps north.
- North from compass follow demotes to position follow, which now really is north-up. With follow off, North resets the bearing as today.
- A follow-mode change still resets pitch per mode, as today (position flat, compass 3D).
- If the tilt drag stutters on the device while following (one viewport transition per frame), the pitch is applied at drag end instead.
- Fits (`select`, `fitCluster`, `recenter`) still turn follow off.

**Key interfaces:**
- The map port's `CameraProps`: gains a semantic follow heading (a constant bearing while position-following; ignored in compass follow). No Mapbox prop name in shared code
- `followCameraProps`: pitch from the store's camera pitch while following; north-up in position follow
- `MapControls` (`handleToggle`, the pan's `onBegin`) and `mapStore.northPressed`

**Acceptance criteria:**
- [ ] Test-first on `followCameraProps` and the store actions: 3D while following keeps the follow mode and changes the pitch; North in compass follow demotes; North with follow off resets as today
- [ ] `@rnmapbox/maps` at 10.3.7 or later, lockfile updated, `/deps-check` clean
- [ ] `docs/architecture/mapbox-gotchas.md` and the stale comments (the `mapStore` claim that the follow viewport snaps north) describe the new behaviour
- [ ] `npm run verify` green
- [ ] Device: while following in both modes, the 3D toggle keeps follow (`state`) and changes the pitch; North from compass follow ends north-up and still following
- [ ] **User:** the tilt drag while following feels smooth, and in the field the puck's arrow keeps turning (T-89)

**Out of scope:**
- Turning follow off for fits
- T-89's diagnosis, beyond reporting what the device shows
