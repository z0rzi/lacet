---
category: bug
size:
triage: needs-investigation
priority:
origin: owner
filed: 2026-12-18
blocked_by: []
---
# T-192: the map card stops for a few frames mid-collapse as the map buttons appear

Owner, 2026-12-18, of the flick down from open: "as the buttons disappear, it looks like the card
pauses its contracting and resumes afterwards". Owner's guess, unchecked: the card tries to fit all
its content before contracting.

**Seen on a recording** (the one of T-191: scrcpy, 60 fps, 30 s of flicks on an activity's detail
card). Card top in screen pixels of 2400, one frame per ~16.7 ms:

| frame | 1105 | 1106 | 1107 | 1108 | 1109 | 1110 | 1111 | 1112 | 1113 | 1114 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| top | 576 | 664 | 744 | **744** | 1272 | 1568 | **1568** | **1568** | 1952 | 2000 |

The card holds for 2 frames, then for 3 (~50 ms), each time jumping on by what it would have
covered meanwhile. The map keeps drawing new frames through both holds, and the floating map
controls (3D, layers, play) appear on frame 1112, inside the second hold. Expected: the card
moves on every frame.

**Supposed, not checked.** A time-based animation that jumps after a hold while the map, drawn on
its own thread, keeps going fits React Native's UI thread being blocked for those frames, by the
render that follows the card's open state flipping (`useSheetOpen`, `src/map/useSheetOpen.ts`, which
re-renders `MapInfoSheet` and its details) and by the map controls mounting or showing
(`HideableOverlay`, `src/map/HideableOverlay.tsx`). Not ruled out: the owner's guess, a layout of the
card's content during the collapse.

T-191 is the other release-time symptom of the same recording; they may share a cause.
