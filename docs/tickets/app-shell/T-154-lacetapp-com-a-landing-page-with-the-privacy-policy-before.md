---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-07
blocked_by: []
---
# T-154: lacetapp.com, a landing page with the privacy policy before the first publication

From the brainstorm on publication and revenue, 2026-12-07. The app needs a website before it is
published, for reasons that are not features: the Play Store asks for a privacy policy URL, the Ko-fi
link lives there and nowhere in the Play build (T-149), and gpx.studio needs a page to link to
(T-155). The owner checked: `lacetapp.com` is available (`lacet.app` is not), and "Lacet" names no
app they could find (the name is T-137's).

Wanted first, a static page:

- the pitch: free, open source, "bring your own trails", plan anywhere and hike here;
- the privacy policy, in honest words: a walker's position and hikes never leave the phone; map tiles
  are fetched from the tile host, which sees the area viewed (never the position) and the IP; a
  source (T-151) sees the IP of who fetches it; Strava (T-124) receives what the walker sends it; a
  crash report (T-139) is sent only by the walker, by email;
- the safety disclaimer (T-138);
- the Ko-fi link, and links to gpx.studio, the Play Store and F-Droid (T-148).

Later, the site's second job, T-135: a walker's hikes on a computer, sent from the phone.

**Note, 2026-12-18** (owner, grilling of T-137). The owner bought `lacetapp.com` on GoDaddy, for three
years. The logo is the orange lace, its drawings in the sibling repo `../on-foot-logos`, folder
`lacet/`. The app itself carries no slogan: the pitch here is the first place to write one.

## Open decisions

Settled, 2026-12-07 (owner): `lacetapp.com`; a static landing page before publication; the viewer of T-135 later.

- The stack and the host (a static site generator, Cloudflare Pages beside the R2 tiles, or other): *fine for grilling*
- The privacy policy's exact text, in French and English (T-140), and the Play data-safety form that has to match it: *fine for grilling*
- Whether the site lives in this repo or its own: *fine for grilling*
