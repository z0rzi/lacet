---
category: bug
size: S
triage: ready-to-implement
priority: later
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

**Triage, 2026-12-20.** Confirmed in the code: rnmapbox 10.3.5's `deletePack` runs its success block on an
error too, the store's `remove` settles every delete and reports nothing, and `TrailActions` shows "Offline map
removed" once it returns. The Mapbox adapter already says in a comment that Android answers a success either
way. The owner ruled: fix the app's half, which holds for any map provider; Mapbox's own bug goes with T-141.

## Brief

**Summary:** the app says an offline map is removed only once the map is no longer listed.

**Current behaviour:** removing a trail's offline map shows "Offline map removed" whatever happened. A map the
provider could not remove is still listed in Settings, Offline maps, and still takes its space.

**Desired behaviour:**
- After a removal the store reads the list of maps again, and tells its caller what is left: nothing, some of
  the maps it was asked to remove, or that the list could not be read.
- "Offline map removed" shows only when nothing is left. Otherwise a toast says the map could not be removed,
  and a `warn` entry goes to the debug log with how many maps are left, no name and no coordinate.
- A cancelled download follows the same rule for "Download canceled".
- The removal still clears the session's own state at once and never rejects, offline too, so that a cancel
  always clears the screen, as today.
- Deleting a trail still deletes the trail when its map could not be removed; the map left behind is logged.

**Key interfaces:**
- `offlineStore.remove` and `removeForTrail`: resolve with what is left, in place of nothing
- `TrailActions`: its two toasts read that answer
- The provider port's `deletePack`: unchanged, its answer not trusted

**Acceptance criteria:**
- [ ] Test-first on the store: a delete that resolves while the map is still listed reports it left. Fails today
- [ ] A map no longer listed is reported removed, whether its delete resolved or rejected
- [ ] A list that cannot be read is not reported as removed
- [ ] The session's progress and tracking for the maps are cleared in every case
- [ ] `TrailActions` shows "Offline map removed" only for a removal that left nothing, and logs the other cases
- [ ] `npm run verify` green

**Out of scope:**
- rnmapbox's `deletePack` itself, and its refusal of a second delete: replaced with the provider (T-141)
- The disk space a removed map keeps (T-126)
