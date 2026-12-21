---
category: enhancement
size: S
triage: needs-triage
priority:
origin: agent
filed: 2026-12-21
from: card-editing
blocked_by: []
---
# T-214: the recording card's editor lists Description with no trail to describe

While recording with no trail, "Edit" on the recording card lists Description among the shown sections, though
the card can draw nothing there: the text comes from the trail followed. Ahead, in the same case, is left out.
Found by the code review of `card-editing`, and kept by a test.

**Decided by the owner, 2026-12-21:** the editor leaves Description out until the recording follows a trail, as
it does Ahead. Its place in the order and its hidden state are kept meanwhile, and come back with the trail.

Why it is listed: `src/features/description/description.ts` declares its section with `needs: null`, which means
any subject may have it. No `SubjectFact` (`src/card/section.ts`) says that a subject can hold a description:
`trail-ahead` is close, but also asks for an elevation profile, and Description needs none. So the change is a new
fact, given by `cardSubject` (`src/card/sectionProps.ts`) to a trail, to a saved activity and to a recording along
a trail, whether or not that trail has elevations.

- A trail and a saved activity with no description keep the row: one can be written for them.
- The test "has no Hidden heading with nothing hidden that could show, and no row for a head it has not"
  (`src/map/__tests__/MapCardSections.test.tsx`) expects the Description row on a recording with no trail, and
  changes with it.
