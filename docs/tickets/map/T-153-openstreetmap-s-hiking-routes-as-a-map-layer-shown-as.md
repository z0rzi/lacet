---
category: enhancement
size: L
triage: needs-grilling
priority: later
origin: owner
filed: 2026-12-07
blocked_by: [T-141]
---
# T-153: OpenStreetMap's hiking routes as a map layer, shown as unchecked

From the brainstorm on publication and revenue, 2026-12-07. The big apps' edge is their trail
database; the app will have none (T-150). OpenStreetMap already holds the marked hiking routes, as
route relations (what Waymarked Trails draws). The owner: "not as a main feature, but as a 'Hey,
this exists, you can use it if you want'".

As landed:

- A map layer over the whole map, not a trail list: a walker sees a marked route and may add it as
  a trail of their own.
- **It never looks like a hike the owner vouches for** (T-152) or a walker's own trail: another line
  style, "source: OpenStreetMap" on it, no difficulty grade.
- **Not free with the tiles:** the Protomaps basemap planned in T-141 does not carry route relations.
  The layer needs its own pipeline, an OSM extract turned into tiles on the same host (R2), refreshed
  from time to time. No server, but data work; it comes after T-141 settles the tile host.
- **ODbL:** OSM attribution on the map; a collection derived from OSM is shared alike, no constraint
  for an open source app. A France-wide extract of hiking routes exists on data.gouv.fr
  ([dataset](https://www.data.gouv.fr/datasets/itineraires-de-randonnee-dans-openstreetmap)).

## Open decisions

Settled, 2026-12-07 (owner): a side layer, visually distinct, after T-141.

- The pipeline: which extract (planet, Europe, France), which tool to tiles, how often refreshed: *fine for grilling*
- What a walker can do with a route: view it only, or add it (or a part of it) as a trail: *fine for grilling*
- Its look, and whether it is a choice of the Layers menu or of the overview: *fine for grilling*
