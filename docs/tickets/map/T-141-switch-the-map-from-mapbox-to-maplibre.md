---
category: enhancement
size: L
triage: needs-grilling
priority: now
origin: owner
filed: 2026-11-28
blocked_by: []
---
# T-141: switch the map from Mapbox to MapLibre

Asked by the owner on 2026-11-28, priority `now` on their word, after a read of what separates the
app from a first publication. The reason given in that conversation: Mapbox bills by monthly
active user and for offline tiles, to be settled before any marketing. The prices were not looked
up.

The swap was planned from the start. `@rnmapbox/maps` is confined to `src/map/providers/mapbox/`
behind the port `src/map/provider/` (`src/architecture/seams.ts`, `map-provider`), and ADR 0002
(`docs/adr/0002-offline-is-a-provider-requirement.md`) says "a MapLibre swap is planned".

Wanted: a MapLibre provider in `src/map/providers/<provider>/` that the app runs on, with what the
Mapbox one gives today: the styles and layers, the route and overview overlays, the puck and the
follow camera, the offline packs, terrain and 3D as far as MapLibre goes.

Decisions it has to respect, read by the scan, not checked further:

- ADR 0002: `MapProvider.offline` is a required member, no capability flag. `supportsTerrain`
  stays a capability, so terrain and 3D may ship unsupported.
- `seams.ts`: the MapLibre package token is registered in the same change.
- Offline-maps spec: pack concepts live in the adapter, never in shared code.
- Provider-cleanup spec: a new provider never sees the old one's packs. Existing downloads are
  lost and owe a one-time native cleanup of Mapbox's tiles (about 650 MB of ambient tiles on the
  owner's phone, by T-126's measurements).
- Overview spec, its escape hatch: clustering, feature presses and file-URL sources port as they
  are; the stretchable pin tag does not, and falls back to haloed text.
- Follow-mode-port, layer-quick-switch and last-camera specs: `position` / `positionAndBearing`,
  the `satellite` flag and the camera translations stay in the adapter.
- `docs/architecture/mapbox-gotchas.md` is rnmapbox's; AGENTS.md sends every map change to it. The
  swap needs its MapLibre counterpart and the pointer updated. D102 was ruled on Mapbox's draw
  order with terrain on.
- `docs/device-checks.md`: every map and offline entry was confirmed on Mapbox and is unconfirmed
  after the swap.
- The `@rnmapbox/maps` plugin and `MAPBOX_DOWNLOAD_TOKEN` in `app.config.ts`, `.env`, CI's fake
  tokens (`verify.yml`) and the toolkit's logcat tags (`tools/device-check/nativeErrors.ts`) go
  with the SDK.

Not decided: which tiles and styles replace Mapbox's (a hosted provider or self-hosted, outdoor
and satellite), where the terrain DEM comes from, which React Native binding.

Overlaps found by the scan on 2026-11-28, not ruled by the owner. Four of them are at `now` and
are work on the SDK this removes:

- T-120 (estimate ten times short): both options on the table are Mapbox's (`TileStore`'s
  estimate, constants measured on Mapbox styles).
- T-126 (a deleted map keeps its disk): cause and fix are Mapbox TileStore semantics.
- T-130 (a download that loses the network): the behaviour seen is the Mapbox SDK's; MapLibre's on
  a network drop is unobserved.
- T-87 (North and 3D turn follow off): its fix is an upgrade of `@rnmapbox/maps`; its port change
  survives.
- T-89 (puck heading freezes): the lead is in rnmapbox 10.3.5; the swap replaces the puck, and the
  freeze is to be watched for again on the new one.
- T-106 and T-100 change files of the Mapbox adapter the swap rewrites; done before it, they are
  done twice.
- T-118 adds a `CameraController` member; T-25 (offline 3D) is cheapest when the DEM source is
  chosen.

**Triage, 2026-12-07.** Confirmed: `@rnmapbox/maps` is the only map package (`package.json`),
confined to `src/map/providers/mapbox/` and registered in `seams.ts`; nothing of MapLibre is in
the repo. No other Ticket asks for the swap (T-142 only names a MapLibre counterpart for one of
its options). The pieces cannot be named until the tiles, the DEM and the binding are chosen, so
it stays L and goes to grilling.

**Note, 2026-12-07** (brainstorm on publication and revenue). The app is to be published free, with
no server beyond tile hosting (T-150). Prices looked up that day:

- **Mapbox** ([pricing](https://docs.mapbox.com/android/maps/guides/pricing/)): map views billed
  per monthly active user, the first 25,000 free; offline downloads excluded from that and billed as
  tile requests, capped at 6,000 tiles per user by default. A rough sketch, not checked: a 30 km
  pack with terrain and satellite is a few thousand tiles, so 1,000 walkers downloading two packs a
  month is several million tile requests, hundreds of dollars a month. Offline is the whole bill.
- **Hosted MapLibre tiles** (MapTiler, Stadia): about $20-25 a month, free tiers non-commercial;
  MapTiler's $25 plan is 500k requests, about 150 offline packs a month. MapTiler's terms allow a
  cache "for a single end user" only.
- **Self-hosted Protomaps**: the planet as one PMTiles file (about 110 GB) on Cloudflare R2, which
  bills no egress: about $1.50 a month of storage and $0.36 per million requests
  ([Protomaps cost](https://docs.protomaps.com/deploy/cost)). Near free; the cost becomes work.
- The public OSM tile servers forbid bulk downloads for offline use. Caching a paid provider's tiles
  to serve them again breaks every provider's terms.
- **Satellite** has no good free worldwide source. France's IGN BD ORTHO (about 20 cm) is open data;
  the Géoplateforme serves it with no key, its other APIs limited per IP (WFS 30 requests/s,
  download 10/s); no rule on bulk offline prefetch through WMTS was found. BD ORTHO is downloadable
  per department under the open licence, so the area of T-152 (Hautes-Pyrénées) can be tiled by the
  owner onto R2, out of reach of any API rule. Switzerland (swisstopo) and Spain (PNOA) have the like.
- MapLibre's Android SDK once pulled in Google services, which T-148's F-Droid build cannot carry.

**Triage, 2026-12-10.** The overlaps at `now` named above are stale: T-120, T-126 and T-130 are `later`, T-87 is `next`. T-87, T-106, T-118, T-120, T-126, T-130 and T-100 each name or wait on this swap.

## Open decisions

Settled, 2026-12-07 (owner): the swap is wanted, at `now`; it is grilled before it is cut.

Settled, 2026-12-07 (owner, brainstorm on publication and revenue): the swap lands before the first publication, Mapbox's offline billing being the reason; the tiles are self-hosted (Protomaps on Cloudflare R2), no hosted provider; satellite comes from open national imagery (IGN BD ORTHO in France) or is absent, never a paid provider; no paid tile is cached and served again.

Still open:

- The outdoor style on Protomaps: paths, contours and hillshade, built by the owner: *fine for grilling*
- Satellite: the owner's tiles of IGN BD ORTHO (which area, which resolution) or the Géoplateforme's WMTS, and what is shown outside France: *fine for grilling*
- Where the terrain DEM comes from (the open AWS terrain tiles are a candidate), and whether terrain and 3D ship unsupported at first: *fine for grilling*
- Whether the MapLibre Android SDK carries Google services, for T-148: *fine for grilling*
- Which React Native binding for MapLibre: *fine for grilling*
- The fate of T-120, T-126 and T-130 (Mapbox SDK behaviour), and of T-87, T-106 and T-100
  (work on the adapter the swap rewrites): rejected as moot, folded, or done first: *fine for grilling*
- The pieces it splits into once the above is settled: *fine for grilling*
