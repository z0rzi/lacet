---
category: enhancement
size: M
triage: needs-grilling
priority: next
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

## Triage (2026-12-01)

The supposition above is confirmed from the source, not on the device. In React Native 0.86 a
control's native view, `ReactViewGroup`, takes every finger that lands on it: its `onTouchEvent`
returns true whenever `pointerEvents` lets it be a target
(`node_modules/react-native/ReactAndroid/src/main/java/com/facebook/react/views/view/ReactViewGroup.kt:281`).
Android splits a multi-touch gesture by finger, each going to the view it went down on, and
nothing in React Native, gesture-handler or rnmapbox turns that splitting off. So a finger that
lands on a button never reaches the map, and switching `pointerEvents` once two fingers are seen
does not hand that finger back: it is already the button's. The owner's wording, "when 2 touches
are detected, the buttons are pass-through", cannot work as written; the wish stands.

Two cases differ:

- first finger on the map, second on a button: the button holds the second finger;
- first finger on a button, second on the map: the map sees one finger only.

Already done: no; the only `pointerEvents` switch over the map is `HideableOverlay`'s, tied to the
sheet. Already filed: none of the 69 Tickets.

## Open decisions

- Settled (owner, 2026-12-01): a pinch that touches a control still zooms the map; one finger keeps the controls as today.
- The mechanism: controls pass-through while a finger is on the map (switched from JS, so a race against a fast second finger), a native touch wrapper in the provider that routes a finger from a control to the map (a new seam entry, and a MapLibre counterpart), or a layout change that keeps fingers off the controls (smaller targets, another position): *worth more brainstorming*
- Whether a pinch that starts with its first finger on a button must work too, or only one whose second finger lands there: *fine for grilling*
- Whether `MapStatusPill` and the record or paused controls count as controls here, beside `MapControls`: *fine for grilling*
