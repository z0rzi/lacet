---
category: bug
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-13
from: elevation-door
blocked_by: []
---
# T-184: devcheck route writes an elevation on the first point of a route that is all noele

`devcheck route 'elevdoor flat' 800:noele` writes a GPX whose first point carries `<ele>`, and no other does:
`routePoints` (`tools/device-check/routeSpec.ts`) pushes the start with `start.ele` before it reads the
first stretch. The trail imported from it reads "0 m gain" on its pill, so a check cannot stage a trail
with no elevation at all. Seen in elevation-door's final check, 2026-12-13.

To reproduce: run the command above and read the GPX's first two `trkpt`.

**Triage, 2026-12-20.** Confirmed in the code: `routePoints` pushes its first point with the start's elevation
before it reads any stretch.

## Brief

**Summary:** a staged route whose first stretch is `noele` has no elevation on its first point.

**Current behaviour:** `devcheck route x 800:noele` writes `<ele>` on the first point and on no other, so the
imported trail reads "0 m gain" and a check cannot stage a trail with no elevation.

**Desired behaviour:** the first point takes its elevation from the first stretch: none when that stretch is
`noele`, the start's otherwise. A graded stretch after a `noele` one still climbs from the last elevation known,
the start's when there was none.

**Key interfaces:**
- `routePoints`: the first point's `ele`

**Acceptance criteria:**
- [ ] Test-first: `800:noele` gives points with no elevation at all. Fails today
- [ ] `200:noele 300:10%` gives none over the first 200 m, then climbs from the start's elevation
- [ ] A route that starts on a graded or flat stretch is unchanged
- [ ] `npm run verify` green

**Out of scope:**
- How the app shows a trail with no elevation
