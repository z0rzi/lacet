---
category: enhancement
size:
triage: needs-triage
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
