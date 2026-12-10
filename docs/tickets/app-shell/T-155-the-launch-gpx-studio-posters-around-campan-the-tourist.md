---
category: idea
size:
triage: needs-human
priority: later
origin: owner
filed: 2026-12-07
blocked_by: [T-154]
---
# T-155: the launch: gpx.studio, posters around Campan, the tourist office, free channels

From the brainstorm on publication and revenue, 2026-12-07. The app's special thing is the hike
itself, along a trail planned somewhere else: "plan anywhere, hike here". Its natural audience is
people who already draw their GPX, and the app's users are reached by distribution more than by
features. Work no agent can do: it is the owner's.

As landed:

- **gpx.studio** (open source, donation-funded, its users draw a GPX then want to walk it): the owner
  contacts its maintainers. Asked of them: a QR code that downloads the drawn GPX on the phone, which
  the app already opens (the `VIEW`/`SEND` filters in `app.config.ts`). Offered: a link back to
  gpx.studio from the app and the site. The app builds no planner of its own (T-150).
- **A local launch** around Campan and Bagnères-de-Bigorre: posters with one QR code per hike of
  T-152, at trailheads, gîtes, refuges and outdoor shops.
- **The tourist office** (Bagnères / Grand Tourmalet): after the Play Store release, with an app
  they can install on the spot. They may hold GPX of the marked routes (content for T-152) and have
  the best wall for a poster.
- **Free channels:** Reddit (r/hiking, r/fossdroid), French hiking forums, Show HN, Mastodon.
- **Measuring it** without analytics: the Play Console's installs and active devices, and aggregate
  request counts on the tile host. F-Droid reports nothing; the Play numbers are a floor. Thousands
  of Android users is the owner's threshold to consider iOS.

**Note, 2026-12-09.** gpx.studio is MIT (`gpxstudio/gpx.studio` on GitHub: SvelteKit, `maplibre-gl`,
a Rust `gpx-rs` compiled to WebAssembly). A fork is allowed but not wanted: its routing runs on
servers, not in the code (`website/src/lib/components/toolbar/tools/routing/routing.ts` calls
`https://graphhopper.gpx.studio/route`, gpx.studio's own, and `https://brouter.de/brouter`, a public
instance), so a fork still needs a routing server; the name is theirs; and it would compete with the
partner. Ruled instead (owner): the QR "send to phone" feature is offered to gpx.studio as a **pull
request upstream**, finished work rather than a favour asked. Supposed, not checked: a QR needs the
GPX at a URL, and gpx.studio may keep files in the browser only, so the PR's design may need a place
to put the file (gpx.studio's side, or T-135's relay); to settle with the maintainers before coding.

## Waiting on

- The owner's message to gpx.studio's maintainers, once the landing page (T-154) exists to link to,
  proposing the QR feature as a pull request and asking how they want it shaped.
- The posters and their places, once T-152's collection exists.
- The owner's visit to the tourist office, after the first Play Store release.
