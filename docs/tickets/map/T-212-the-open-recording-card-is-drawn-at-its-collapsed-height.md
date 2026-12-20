---
category: bug
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-12-20
from: company-pace
blocked_by: []
---
# T-212: the open recording card is drawn at its collapsed height after a change of company, while the app holds it open

Seen once, on 2026-12-20 at 17:45:59, during the device check of `company-pace`, release build of
`e441f861`, OnePlus DN2103, Android 13. A ride was recorded along a trail, the card open, the phone
standing still. On the title line's pencil's sheet the one companion was unpicked, and the sheet closed
with back. The card then stood at its collapsed height: the title, the pencil and the ahead lines gone,
the elevation graph drawn over Trails, Activities and Settings. Its pip still said `Show less`. It stayed
so for at least 25 s; a tap on the pip to collapse it, then another to open it, put it right.

What is known:

- The sheet never moved: the log's last `sheet settled` before it is `{ mode: recording, index: 1 }` at
  17:45:50, and the next one is the tap's, at 17:46:33. A height measured anew would have logged one.
- The native view tree, dumped while it was broken, has the card's inner views at the collapsed layout: the
  clip of the details is `0,282-984,282`, of no height, round a child still laid out at the open card's
  608 px. So the height drawn is not the one the sheet holds.
- The change of company redraws the ahead lines with no new fix, and no other change of the card's height.

Not established: the cause, and whether it came with `company-pace`, which changes nothing under
`src/map/` or `src/card/`. To look at first: a React commit that puts back the animated height of the
card's frame (`src/map/CardFrame.tsx`, gorhom's sheet) at the value of its last render.

**To reproduce:** 1 of 5 changes of company with the card open along a trail. The same steps replayed
once did not show it, nor did opening and closing the pencil's sheet with no change.
