---
category: bug
size:
triage: needs-triage
priority:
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
