---
category: enhancement
size: M
triage: needs-grilling
priority: later
origin: owner
filed: 2026-12-07
blocked_by: []
---
# T-149: a walker can support the app: a supporter purchase on Play, a Ko-fi link on F-Droid

From the brainstorm on publication and revenue, 2026-12-07. The app is free, with no ads and no
paid tier; the owner's goal is to cover the costs (tile hosting) and, at best, "a few restaurants
per month". Dropped that day, with their reasons: a paid app or a separate paid "+" app (an unknown
app with a price tag is not installed; a second app splits reviews and its data, ADR 0004), ads
(about €10-30 a month at 3,000 users, AdMob's tracking, a consent banner, F-Droid's "Ads"
anti-feature, no ad loads offline in the mountains), a paid tier on satellite or offline.

Google Play's Payments policy, read that day
([policy](https://support.google.com/googleplay/android-developer/answer/9858738)): an app "may not
lead users to a payment method other than Google Play's billing system", which covers "in-app
webviews, buttons, links, messaging, advertisements, or other calls to action" and the store
listing itself. Its only donation carve-out is "tax exempt donations". So:

- **Play build:** no Ko-fi link in the app or its listing. Support goes through a Google Play
  Billing in-app purchase that unlocks nothing.
- **F-Droid build** (T-148): no such rule, and F-Droid's listing has a Donate field; a Ko-fi link in
  the app. Google Play Billing is non-free and stays out of it.
- **The website** (lacetapp.com): the Ko-fi link; the policy does not cover the developer's own site.

Supposed, not designed: billing is a native SDK, so it sits behind a seam registered in
`src/architecture/seams.ts`, the F-Droid build swapping it for the Ko-fi link.

## Open decisions

Settled, 2026-12-07 (owner): free app, no ads, no "+" app; a supporter purchase on Play, a Ko-fi link on F-Droid and on the website, none in the Play build or listing.

- One-time amounts (€2 / €5 / €10), a monthly supporter subscription, or both: *fine for grilling*
- When and how the app asks (after a number of saved activities, in Settings only), and what it says: *fine for grilling*
- Whether a supporter gets anything visible (a badge, an icon), or nothing at all: *fine for grilling*
- The billing seam and how the F-Droid build drops it: *fine for grilling*
