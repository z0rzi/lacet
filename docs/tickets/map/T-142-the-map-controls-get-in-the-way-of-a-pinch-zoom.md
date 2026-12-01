---
category: enhancement
size:
triage: needs-triage
priority:
origin: owner
filed: 2026-12-01
blocked_by: []
---
# T-142: the map controls get in the way of a pinch zoom

Owner wish, 2026-12-01: "When pinching the screen to zoom / unzoom the map, the map controls
should be pass-through, so they don't get in the way. It happens fairly often that I try to
unzoom, and the buttons get in the way. When 2 touches are detected, the buttons are
pass-through."

Wanted: while two fingers are down, the controls floating over the map take no touch, so a pinch
that starts or lands on one still zooms the map. One finger keeps the controls as they are (tap,
the 3D button's tilt drag, the layers button's swipe).

The controls over the map (`src/map/MapScreen.tsx`), all inside `HideableOverlay`
(`src/map/HideableOverlay.tsx`), which already switches `pointerEvents` between `'box-none'` and
`'none'` when the sheet is pulled past half the screen:

- `MapControls` (`src/map/MapControls.tsx`): North, 2D/3D (with its tilt `Gesture.Pan`), layers
  (with its swipe `Gesture.Pan`), frame route, location;
- `RecordButton`, or `PausedControls` while paused.

`MapStatusPill` sits outside that overlay; whether it counts is open. The pinch itself is the map
SDK's, behind the provider seam (`src/map/providers/`).

Supposed, not checked against the code or the device: flipping `pointerEvents` once the second
finger is seen may come too late, since Android hands a pointer to the view it landed on when it
goes down, and a first finger already held by a button would not reach the map. Which finger lands
where (first on a button, or the second) and how each case is routed is the first thing to find.

Neighbours: T-87 changes `MapControls`' 3D toggle and tilt drag; T-88 would add a button to the
same cluster. A pinch cannot be driven over adb on the owner's phone (T-118), so the gesture is
the owner's to check.
