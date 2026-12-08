---
category: enhancement
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-11-28
blocked_by: []
---
# T-138: a first launch explains the app, its permissions and how to add a first trail

Found on 2026-11-28, reading the repo for what separates it from a first publication.

A first launch opens on an empty map with the system's location prompt in front:
`useLocationPermission` (`src/map/useLocationPermission.ts`) asks on map mount. The notification
permission is asked at the first recording (`src/recording/notificationAccess.ts`), the background
location one at recording start (record-activity spec). Nothing says what the app does or how a
first trail gets in; the only guidance is the two empty-list texts (`app/trails.tsx`,
`app/activities.tsx`).

Wanted: a first-run flow that says what On Foot does, explains each permission before the system
asks for it (location, "Allow all the time", notifications), and leads to a first trail (add a
GPX, or share one to the app). The Play Store asks for an in-app disclosure before the background
location prompt; that requirement is from memory, to be checked against the current policy.

Overlaps found by the scan on 2026-11-28, not ruled by the owner:

- T-108 (ready, `now`) keeps the asks where they are ("With either missing, the request is made
  as today") and rewrites the same two functions. Whichever lands second rewrites the other's
  tests.
- T-111 has an open decision on where the walker sees the battery-optimisation ask; this flow is
  the obvious place.
- The hiking-ux finding F22, "Location permission denied at launch never told… Ticket later
  (D36)" (`docs/specs-archives/2026-11-06-hiking-ux-design.md`), never got a Ticket; this covers
  it.

Decisions this has to respect or revise: the background permission asked at recording start, with
its denial explained (`2026-08-22-onfoot-rn-record-activity-design.md`); the ruled wording of the
permission alert (`2026-09-17-onfoot-rn-resume-location-gate-design.md`); the ruled empty text of
the Trails tab. Existing shape: the launch gate (async readiness, render children, release the
splash) already has two instances, `MapLaunchGate` and the migrations gate; an onboarding gate is
the third. An onboarding-done flag is the only new persisted state.

**Note, 2026-12-07** (brainstorm on publication and revenue). Two additions the owner agreed to:

- **A safety disclaimer** on the first launch, and in the store listing: the app is no sole means of
  navigation in the mountains. The reasons given: a GPX can be wrong (drawn over OSM data that shows
  a closed, private or dangerous path as walkable, and the app then guides along it with confidence);
  GPS drifts 20-50 m in canyons, forests and steep valleys; outside the downloaded area the map goes
  blank with no network; the phone's battery can die. A curated hike of T-152 carries the
  disclaimer beside it too.
- **A first trail without a GPX:** the collection of T-152 is a candidate for what a walker with no
  GPX of their own is offered here; how it is found is an open decision of T-152.
