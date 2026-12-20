---
category: bug
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-12-19
from: phone-reservation
blocked_by: []
---
# T-207: an offline map that could not be removed is said to be removed

Read in the source on 2026-12-19 (phone-reservation, Task 06), not reproduced. Every build is concerned.

`deletePack` in rnmapbox 10.3.5's `RNMBXOfflineModule.kt` handles the tile store's answer with
`expected.value.also { ... } ?: run { ... }`. The missing `?.` runs the success block on an error too: the
pack is marked `INVALID` and the promise resolves, then the rejection comes too late. Until the app
restarts, a second delete of that pack is rejected as "has already been deleted".

Above it, `remove` in `src/map/offline/offlineStore.ts` ignores a failed delete on purpose, so that a
cancel always clears its state, and `src/trails/TrailActions.tsx` then shows "Offline map removed"
whatever happened.

To reproduce: make `tileStore.removeTileRegion` answer an error, then remove a trail's offline map. The
toast says it is removed, and Settings, Offline maps still lists it.

The check copies do not rely on that answer: they list the packs again (`src/checkHooks/offlineMaps.ts`).
T-141 (MapLibre) replaces this store.
