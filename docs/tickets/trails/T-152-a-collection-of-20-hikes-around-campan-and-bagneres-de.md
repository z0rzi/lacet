---
category: enhancement
size: M
triage: needs-grilling
priority: later
origin: owner
filed: 2026-12-07
blocked_by: [T-151]
---
# T-152: a collection of 20 hikes around Campan and Bagnères-de-Bigorre, checked by the owner

From the brainstorm on publication and revenue, 2026-12-07. The owner lives in the Vallée de Campan,
near Bagnères-de-Bigorre (Hautes-Pyrénées), and knows its hikes well. The idea: a local launch, with
posters in the area (T-155) leading to a collection of hikes the owner vouches for.

Why it is not the trail database the brainstorm rejected: a bounded, edited collection by one
author, with no submissions and no moderation. It also answers a first launch with nothing in it: a
walker with no GPX of their own has something to open (T-138 is a candidate place to offer it).

As landed:

- **20 hikes**, not 100: each one has to stay true (paths close, landslides happen).
- **Sources:** hikes the owner walked and drew (gpx.studio), hikes given with written permission
  (an email is enough), named on the hike. Never copied from Wikiloc, Visorando, VisuGPX, AllTrails
  or Decathlon Outdoor: their terms, and the EU database right on a collection. "GR®" is a
  trademark of the FFRandonnée: no route is named after a GR, no topoguide text is copied.
- **Open data**, checked that day: nothing usable for the Hautes-Pyrénées (no departmental hiking
  dataset, no public Geotrek instance found). The tourist office (Bagnères / Grand Tourmalet) is the
  lead for marked routes, approached after the Play Store release (T-155).
- **Each hike carries** the date the owner last checked it, its difficulty, its season ("snow until
  June") and the disclaimer beside it: the owner now recommends a mountain route.
- **Delivered as the first source of T-151**, a static file on the tile host (R2), never in the APK:
  the rest of the world would carry it, and every fix would need a release. One QR code per hike on
  a poster opens that hike in the app.
- **Positioning unchanged:** "bring your own trails, here are a few to start", never "the Pyrenees
  app".

## Open decisions

Settled, 2026-12-07 (owner): 20 hikes, the owner's own or given with permission; a static file as the first source of T-151; one QR per hike; the app stays "bring your own trails".

- Which 20 hikes, and the fields each one carries beyond date checked, difficulty and season: *fine for grilling*
- How a walker finds the collection: first launch (T-138), the trails list, only the posters' QR codes: *fine for grilling*
- What a QR code holds (a link to the hike's GPX, a link to the collection) and what the app does when it is not installed: *fine for grilling*
- The disclaimer's wording on a hike: *fine for grilling*
