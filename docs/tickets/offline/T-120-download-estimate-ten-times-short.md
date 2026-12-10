---
category: bug
size: M
triage: needs-grilling
priority: later
origin: agent
filed: 2026-11-16
from: "[[2026-11-15-check-hooks-design]]"
blocked_by: []
---
# T-120: the offline download's size estimate is a tenth of the pack it downloads

**Severity** (before the migration): investigate.

In the check-hooks final check of 2026-11-16 (its report, part 2, step 9 and "Other
observations"), the download sheet read `~4 MB` for a 300 m trail's Outdoors map before the
download; Settings → Offline maps then listed 40 MB for that pack, and 40 MB for a second 300 m
trail's.

The estimate is a tile count times a flat 25 KB per vector tile (`src/map/offline/estimate.ts:27-35`,
`src/map/offline/constants.ts:7-8`), over zooms 10 to 16. A small pack's actual size is likely
dominated by what the tile count leaves out (the style's resources, fonts and sprites, the
terrain's DEM tiles), which would make the ratio worst on short trails; not measured.

The estimate is not only shown: it feeds the disk-space refusal and the mobile-data prompt
(`src/map/offline/plan.ts:22`, `src/map/offline/downloadConsent.ts`), both of which then under-ask
by the same factor. The disk-space refusal is still unchecked on a device (`device-checks.md`).

## A longer trail, 2026-11-16

In the check-hooks owed checks (release build of `f864514`), a 6 km straight line's Outdoors map
read `~13 MB` before the download and `✓ Downloaded · 49 MB` once done: 3.8 times the estimate, against
10 for the 300 m trails. Across the three, the actual size is about the estimate plus 36 MB (4 →
40, 13 → 49), which fits the guess above: the per-tile part about right, a fixed part the count
leaves out. So "ten times" holds for short trails only.

## Triage (2026-11-24), read from the source, not measured

- **The estimate** is `tileCountForBounds(bounds, 10, 16)` times 25 KB (vector) or 90 KB (raster):
  one source's tiles, no style JSON, sprites or glyphs, and no difference between styles (Default,
  a 3D Standard style, is counted like Outdoors). It feeds the chooser rows,
  `planOfflineChanges().toDownloadBytes` and `guardDownload`, so the disk refusal (estimate plus the
  100 MB reserve) and the mobile-data prompt.
- **The size shown after** is the region's `completedResourceSize` (Android sends no
  `completedTileSize`), every resource the region references; Settings sums it per pack.
- **The likely fixed part is the style pack.** rnmapbox 10.3.5's `startLoading` passes
  `StylePackLoadOptions` (glyphs `IDEOGRAPHS_RASTERIZED_LOCALLY`) inside the tileset descriptor, so
  each region downloads and counts the style JSON, the @2x sprite and the glyph PBFs of every font
  stack the style uses, all Unicode ranges but CJK. Size-independent, which fits "estimate + 36 MB".
  Zooms 10–12 are a handful of tiles whatever the length: near-fixed, too small to make 36 MB.
- **The terrain DEM is not in any pack**: it is a runtime `RasterDemSource` in the adapter, outside
  the style JSON. Touches T-25.
- **Shared resources are likely counted per pack**: TileStore stores style resources once, while
  each region's size counts all it references, so two trails on one style each read ~40 MB and
  the Settings total over-reports disk use.
- **Two data points only** (the two 300 m trails are one), so a fixed-plus-slope fit is exact by
  construction: "the per-tile part about right" is not shown yet.
- **A native estimate exists, unexposed**: Mapbox Common 24.23.1 (in the build) has
  `TileStore.estimateTileRegion` (`transferSize`, `storageSize`, `errorMargin`); rnmapbox 10.3.5
  does not wrap it. Using it means a native module in the Mapbox provider, an optional port member
  (MapLibre has no equivalent) with the tile-count fallback, and a `seams.ts` entry.
- The 100 MB reserve hides the shortfall for small packs; the mobile-data prompt is where it shows.

The fix is a choice, made once the measurement is in: a measured overhead per style added to the
tile estimate (S; drifts with Mapbox style updates, over-asks for a second pack on a style already
held) or the native estimate behind the port (M–L). Also open for then: what the shown size means
(bytes to transfer, the pack's storage, the disk delta), whether the Settings over-count is fixed
here or filed apart, and whether the DEM goes into packs (T-25).

**The next dig** (owner ruling 2026-11-24: measure first), on the phone with a release build: for
one short and one long trail, per style (Outdoors, Default, Satellite), the size reported for the
first pack on a style and for a second pack on the same style, and the app's data-folder size
before and after each (`du` on the TileStore), so the style pack's share, the per-tile slope and
the double count are each a number.


## Measured on the device (2026-11-25)

Release build of master with check hooks; the estimate and the size read from the chooser's labels
(`~N MB` before, `✓ Downloaded · N MB` after); disk added read as the app's data size from
`dumpsys diskstats` after forcing the disk-stats job, since the app is not debuggable and `du` on the
TileStore is out of reach. Fifteen packs, short (300 m) and long (6 km) straight lines from French
town centres, sea points as near-empty controls. Evidence `.scratch/device-checks/2026-11-25/t120-*`,
not kept in the repo. The estimates match `estimatePackSize` exactly.

| Pack | Tiles | Estimate | Shown | Disk added |
|---|---|---|---|---|
| Default, 300 m, town (first on the style) | 160 | 4.0 MB | 40 MB | 39.6 MB |
| Default, 6 km, same start | 355 | 8.9 MB | 56 MB | 16.9 MB |
| Default, 6 km, other town | 394 | 9.9 MB | 81 MB | 81.5 MB |
| Default, 300 m, sea | 166 | 4.2 MB | 394 KB | 0.43 MB |
| Outdoors, 300 m, town | 176 | 4.4 MB | 47 MB | 47.4 MB |
| Outdoors, 6 km, same start | 381 | 9.5 MB | 52 MB | 4.6 MB |
| Outdoors, 6 km, town in the same ~zoom-5 zone | 411 | 10.3 MB | 45 MB | 11.0 MB |
| Outdoors, 300 m, 25 km from the first | 160 | 4.0 MB | 38 MB | 3.9 MB |
| Outdoors, 300 m, town in the same zone | 179 | 4.5 MB | 37 MB | 7.8 MB |
| Outdoors, 300 m, sea (another zone) | 156 | 3.9 MB | 13 MB | 13.4 MB |
| Outdoors, 6 km, same sea start | 338 | 8.5 MB | 13 MB | 0.004 MB |
| Outdoors, 300 m, open ocean | 133 | 3.3 MB | 6 KB | 0.02 MB |
| Satellite, 300 m, town | 168 | 15.1 MB | 89 MB | 88.8 MB |
| Satellite, 6 km, same start | 364 | 32.8 MB | 148 MB | 59.6 MB |
| Satellite, 300 m, sea | 176 | 15.8 MB | 4 MB | 4.25 MB |

- **The estimate is off, but not by a flat factor**: 2 to 10 times low in towns, too high over the
  sea.
- **The style pack is not the fixed part (refuted):** an ocean pack reads 6 KB on Outdoors, 394 KB
  on Default, 4 MB on Satellite.
- **The "fixed 36 MB" is a regional part, Outdoors only:** about 30–34 MB shared at a coarse tile
  scale (roughly zoom 5, ~1,000 km). The first pack in a zone pays it; later ones report it again
  while adding little to disk. The earlier 300 m trails and their 40 MB sit in one such zone. Default
  and Satellite show none. Why is unknown; the guess, unproven, is the TileStore pulling low zooms
  of `outdoors-v12`'s composite source below the zoom-10 floor.
- **Per extra tile:** Outdoors 22–24 KB (the 25 KB constant holds); Default 82–86 KB at a town's
  edge, 206–250 KB in a centre, 2.4 KB at sea (25 KB is 3–10 times low in towns); Satellite
  301–304 KB, about 530 KB in a centre, 24 KB at sea (90 KB is 3–6 times low).
- **Settings over-counts (confirmed):** the fifteen packs read 663 MB there and added 379 MB to
  disk; each pack's size includes the shared regional part and any overlap.
- **Deleting a pack frees no disk:** filed apart as T-126.
- **The terrain DEM stays out of packs** (T-25), though Standard and Standard Satellite declare a
  `mapbox-dem` source in their style JSON. T-86 relies on the same estimate.

**Triage, 2026-12-10.** T-141 (MapLibre, self-hosted tiles ruled 2026-12-07) makes this estimate Mapbox-only until the swap.

## Open decisions

- Settled (owner, 2026-11-24): measure before choosing; done 2026-11-25.
- Settled (owner, 2026-11-25): the disk not freed on deletion is its own Ticket, T-126.
- The estimate's source: constants per style plus an Outdoors regional part skipped when a pack already covers the zone (S–M, rough: tile content varies about 100 times between sea and town, and drifts with Mapbox's styles), or Mapbox's native `TileStore.estimateTileRegion` behind an optional provider-port member with the tile-count fallback (M–L; first check whether it sees the regional part): *worth more brainstorming*
- Whether mountain trails, the app's real ground, are measured before choosing: *fine for grilling*
- What a shown size means, before and after a download: bytes to download, or disk used (rnmapbox gives no per-pack disk figure): *fine for grilling*
- Whether Settings' over-count is fixed here or filed apart: *fine for grilling*
