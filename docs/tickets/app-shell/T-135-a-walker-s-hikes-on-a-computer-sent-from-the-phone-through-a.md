---
category: enhancement
size:
triage: needs-grilling
priority: later
origin: owner
filed: 2026-11-28
blocked_by: [T-154]
---
# T-135: a walker's hikes on a computer, sent from the phone through a relay that reads nothing

Owner idea (brainstorm of 2026-11-25 to 2026-11-28, parked as T-132), for later. It first held two
wishes: draw a trail on a computer and get it onto the phone by a QR code, and see one's activities
on a computer, the phone sending them for one session. The scan used for the QR code is T-88's
camera button when no recording runs.

**Rewritten 2026-12-07** (brainstorm on publication and revenue):

- **Drawing a trail is dropped.** A planner's hard part is snapping a line to real paths, which needs
  a routing server (BRouter or GraphHopper self-hosted, or a paid API): the app's first real server,
  and a competitor to gpx.studio, the partner of T-155. Drawing stays gpx.studio's; getting its GPX
  onto the phone by QR is asked of gpx.studio (T-155). T-20 (create a trail on the map, in the app)
  is untouched.
- **Kept, the site's second job after the landing page (T-154):** a walker's hikes on a big screen,
  shown the way the app shows them (a trail with all its activities, the elevation graph, the route
  colouring, the figures), which a GPX opened in gpx.studio cannot show. "Open a GPX" on the site is
  not wanted: gpx.studio does it.
- **The transfer, without an account or storage:** a Cloudflare Worker holds an encrypted payload for
  about ten minutes, then deletes it. The key is in the link's `#fragment`, which a browser never
  sends, so the relay holds data it cannot read. Phone to computer: the app encrypts and uploads, the
  computer opens the link. The browser may keep what it received (IndexedDB), on that computer only.
  Likely within Cloudflare's free tier; a few hundred lines.
- This is the first time a walker's hikes leave the phone, by their own act, unreadable on the way.
  The relay is one of the servers T-150 allows.

Neighbours (scan of 2026-11-28): T-11 (GPX export) gives the writer that sending activities needs,
and already gets a file out by the share sheet. T-124 (Strava) is the other upload of a track, and
its token endpoint is another Worker beside this one. T-24 and T-16 touch the import route; T-10 is
where a trail edited elsewhere would land.

## Open decisions

Settled, 2026-12-07 (owner): no drawing on the site; the hike viewer and a relay that stores nothing readable, after the landing page; no account.

- The relay: encryption scheme, expiry, size limit, and abuse (an anonymous file drop can host junk): *fine for grilling*
- What the phone sends (every activity, a choice, a trail with its activities) and in which format (T-11's GPX, or the app's own): *fine for grilling*
- Whether the site keeps what it received in the browser, and how a walker clears it: *fine for grilling*
- Whether the relay also carries computer to phone (a GPX dropped on the site, a QR on the screen), beside gpx.studio's own QR: *fine for grilling*
