---
category: bug
size:
triage: needs-investigation
priority: next
origin: agent
filed: 2026-11-25
from: T-120
blocked_by: []
---
# T-126: a deleted offline map keeps its disk space

Found by T-120's measurements on 2026-11-25 (release build of master, owner's phone). Fifteen test
packs were downloaded, then deleted with their trails: Settings → Offline maps went back to its
283 MB, but the app's data stayed at 1,107 MB (1,106 MB after a relaunch) against 727 MB before the
test. Before the test the phone already held 727 MB of app data for 283 MB of packs. So a walker
who removes an offline map gets none of its space back. Data size read from `dumpsys diskstats`
after forcing the disk-stats job; evidence `.scratch/device-checks/2026-11-25/t120-sizes.txt`, not
kept in the repo. About 380 MB of test tiles are still on the owner's phone.

Read from the source, not checked: rnmapbox 10.3.5's `deletePack` calls only
`tileStore.removeTileRegion`. The guess, unverified: the TileStore keeps a removed region's tiles
until a quota evicts them; whether the app sets a quota, and what the default is, is not known. The ambient cache may hold the same tiles a second time.

Where the dig starts: the TileStore's quota and eviction options (`TileStoreOptions.DISK_QUOTA`)
and the ambient cache's clear call, in Mapbox's docs for the Maps SDK and Common versions in the
build; then on the phone, delete a pack and read the app's data before and after with each option.
A fix would live in the Mapbox provider behind the offline port.
