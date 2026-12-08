---
category: enhancement
size: L
triage: needs-grilling
priority: later
origin: owner
filed: 2026-12-07
blocked_by: []
---
# T-151: trails come from sources: a catalogue reached by URL, or a bundle file

From the brainstorm on publication and revenue, 2026-12-07. The app stays "bring your own trails",
with no trail database of its own. The owner wants a way to add new sources of trails, "in case me
or other devs want to get crafty and add their own sources", and for a personal use: their own
experimental source, served from their computer, browsed from the phone.

What a source is, as landed:

- **Data, never code.** A static catalogue: an index (JSON: the source's name, author, licence, and
  per trail its difficulty, season and the date it was last checked) beside the trails' GPX files,
  hosted anywhere (GitHub Pages, R2). The model is a podcast feed or an F-Droid repository. Google
  Play forbids downloading executable code, so adapters for live APIs (Geotrek, maybe one day) are
  the owner's own code in the repo, never plugins.
- **Reached by URL, or imported as a file.** The same format as one file, a **bundle**: shared to
  the phone, imported, offline. The owner's wording: you export a file, and the file is a GPX or a
  bundle; the noun "export" stays the action.
- **The owner's 20 hikes (T-152) are the first source**, in this format.
- **Trust:** each trail shows its source and author; adding a source is the walker's explicit act;
  no default directory of sources the owner would have to moderate.
- **Privacy:** fetching a source tells its host the walker's IP; one line of the privacy policy
  (T-154).
- **The format stays static.** A source's complexity (scraping, auth, refresh) lives on the
  source's side, never in the protocol. The owner's personal scraper is private and never in this
  repo: an open source app must contain nothing tied to a third-party site.
- **Plain HTTP on the local network:** debug builds already allow it
  (`android/app/src/debug/AndroidManifest.xml`, `usesCleartextTraffic="true"`); the release build
  stays strict, and Tailscale's HTTPS (`*.ts.net`) reaches a local source from it.

Supposed from the code, not designed: a source's trails enter through the existing import path
(`src/trails/importTrail.ts`, `src/data/trails/gpx/parse.ts`), and a shared bundle through the share
intent (`src/trails/useIncomingShare.ts`, the `VIEW`/`SEND` filters in `app.config.ts`). Fetching a
URL goes through the connectivity seam (`src/net/`).

## Open decisions

Settled, 2026-12-07 (owner): sources are static data, by URL or bundle file; the owner's 20 hikes are the first; no runtime code plugins; the "add a source" screen waits until a second real source exists.

- The catalogue and bundle format: fields, versioning, a licence field, and whether it reuses the French national hiking-route schema (schema.data.gouv.fr): *fine for grilling*
- The glossary word for the file ("bundle" or another), and for a source: *fine for grilling*
- Whether a trail from a source is copied into the walker's trails or stays linked to its source, and what an update of the source does to it: *fine for grilling*
- How a source's trails look different from the walker's own and from the OSM layer (T-153): *fine for grilling*
