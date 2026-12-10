---
category: bug
size: M
triage: needs-grilling
priority: later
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

## Investigation (2026-11-26)

**Cause, seen on the device:** a removed pack's tiles stay in Mapbox's TileStore, and a download
of the same area reuses them. Release build `40cd38c`, `/data` usage read with `df` (the disk-stats
job no longer refreshes: battery full, not charging). Outdoors pack of a 300 m trail: the first
download +32 MB in about 5 s; Remove offline map: +0 MB; the same pack downloaded again: +132 KB,
done in about 3 s. A day after T-120's test the app's data still read 1,106 MB.

**Read from the SDK** (Maps 11.23.1, Common 24.23.1, `@rnmapbox/maps` 10.3.5's pin, no override in
`app.config.ts`): `TileStore.removeTileRegion` "will move [the region's resources] to the ambient
cache", eviction "might be deferred"; `TileStoreOptions.DISK_QUOTA` defaults to "no quota", so
ambient data is never evicted. Mapbox's offline guide: "You can fully remove tiles that have been
downloaded by setting the disk quota to zero." `TileStore.clearAmbientCache` clears the tiles no
region still holds. The map's own disk cache is separate (`Mapbox.clearData()` does not touch the
TileStore). What rnmapbox gives JS: `Mapbox.TileStore.shared().setOption(key, domain, value)`
(per domain only, whether `disk-quota` takes effect per domain is not known),
`Mapbox.clearData()`; `offlineManager.clearAmbientCache()` is a stub that only warns. rnmapbox's
`deletePack` calls `removeTileRegion` only and never `removeStylePack` (a few MB per style, not
the bulk).

About 650 MB of ambient tiles are on the owner's phone now: T-120's 380 MB and about 266 MB from
this investigation's downloads.

**Triage, 2026-12-10.** T-141 (MapLibre) changes the offline store: this is Mapbox-only until the swap.

## Open decisions

- Whether removed tiles are cleared at once (a re-download then fetches again) or kept up to a cap as a re-download cache (a disk quota, and what it does to installed packs): *worth more brainstorming*
- The mechanism: native `TileStore.clearAmbientCache` through a patch or a small native module in the Mapbox provider (a new seam entry), or `disk-quota` through rnmapbox's `TileStore.setOption`, after a spike that shows a per-domain quota evicts and leaves installed packs whole: *fine for grilling*
- When it runs: after each removal, at launch, or from a Settings action; and whether the space already held on phones is reclaimed once: *fine for grilling*
