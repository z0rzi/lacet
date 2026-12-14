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

**Note, 2026-12-10.** Checked: gpx.studio is a static site and keeps files in the browser only
(IndexedDB, `website/src/lib/engine/storage.ts`). The owner opened the issue upstream without waiting
for the landing page: https://github.com/gpxstudio/gpx.studio/issues/420. It proposes four ways (a
relay, peer-to-peer, the compressed route inside one QR code, an animated QR read by a page on the
phone) and prefers the two with no server. Measured on six routed routes: 2 to 114 km fit one QR code
within about 2.4 m of the original, kept points rounded to 5 decimals (owner's ruling). The phone side
builds on their open issue #314 (Web Share). The scripts and results are in
`.scratch/gpx-qr-compression/`. Not tested: recorded GPS tracks, and scanning a large QR off a screen.

**Note, 2026-12-14.** The maintainer answered on 2026-12-12: interested, users often ask for file
sharing, and sharing one file with several people would be welcome. He keeps infrastructure light but
finds a server-based temporary share "not unreasonable"; his planned mobile app does not conflict. The
owner replied on #420 and changed direction: the relay on gpx.studio's side instead of the route
inside the QR code, whose link is too long to paste in a chat. Proposed there: a "Share" button in the
export dialog that uploads the full GPX and returns a short link, copied or shown as a QR code; the
link opens the route in gpx.studio on any device and has a plain download address other apps can
fetch; files deleted after a set time; the upload gzipped and capped at 5 MB compressed, with a rate
limit per visitor. Asked of him: where the server lives, whether files are encrypted with the key
after the `#`, and the limits. The compression measured on 2026-12-10 is dropped from the pull request.
Promised there: the Android test of the Web Share API he asked for in #314, before a draft pull request.
On Foot importing straight from a scan needs its own scanner (T-88) fetching that download address: a
camera scan opens the browser.

## Waiting on

- The maintainer's answer to the owner's reply on gpx.studio issue #420 (the server's place, encryption,
  limits), which decides the shape of the pull request.
- The Android test of the Web Share API promised on #314: the tap on the phone is the owner's.
- The link back to gpx.studio from the site, once the landing page (T-154) exists.
- The posters and their places, once T-152's collection exists.
- The owner's visit to the tourist office, after the first Play Store release.
