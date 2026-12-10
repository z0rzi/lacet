---
category: enhancement
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-12-08
from: T-132
blocked_by: [T-122]
---
# T-160: a detail card is built from sections, one of them its head

Piece 5 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). T-122 (the open card re-snaps to its measured height) goes first and is the rule this keeps.

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Pill**, **Sport**. ADR 0005 holds: a sport is settings, never a branch.

**Triage, 2026-12-10.** What feature-list (975aa69) built shapes this: `FeatureOutput` has only `kind: 'field'`, and Elevation, Ahead and Pace have no outputs, so their switches are hidden; turning Elevation off needs a section output kind first. The activity card's description and who-was-there already render through the field registry's display part (`activityShows`): sections take that part over, never run beside it. T-158 has landed, so who-was-there is a section now.

## Brief

**Summary:** the trail, recording and activity cards render their content from a list of sections, one of them the head, laid out as today by default.

**Current behaviour:** each card names its content one by one. The elevation graph is always what the collapsed card shows. The open card caps at 80% of the screen (`OPEN_TOP_MAX_RATIO`) and scrolls past it.

**Desired behaviour:**

- A section is a component a feature declares, or one of the two that belong to no feature: the
  Stats grid (today's `MetricsGrid`) and the list of linked activities. The sections today: the
  elevation graph, the ahead lines, Stats, the description, the linked activities, and who was
  there once T-158 is in.
- The title, the badge row under it and the actions menu are a fixed frame, not sections. The
  title stays right under the head.
- Each card, for each sport, has an ordered list of shown sections and a head. The defaults
  reproduce today's cards exactly, the graph as head everywhere. The lists are read through one
  function that takes the sport and the card; nothing edits them yet (T-161).
- **The head** is always the first thing on the card, collapsed or open. A section may be a head
  when it declares a fixed height; it may draw a cropped form at that height. Opening the card
  grows the head to its full form in place; no section changes place. Heads may differ in height;
  the map's controls move when the head changes, not while it is watched. Head-capable today: the
  graph, the ahead lines, Stats (its first row of tiles).
- A section whose subject can never have its data is left out of that card (the ahead lines on a
  saved activity). One that is only empty for now keeps its place and shows its empty state: the
  card never jumps during a recording.
- A feature turned off takes its sections out of every card. When the head's feature is off or its
  section is left out, the head is the first shown section that can be one; with none, the card
  collapses on its pip row alone.
- The open card follows its content's height up to the 80% cap and scrolls past it (T-122's rule).
- A section that throws while rendering shows nothing in its place and logs a `warn` line; the rest
  of the card renders.

**Key interfaces:**
- `sheetHeaderHeight`: the head's height comes from the section that is the head
- `MetricsGrid`, `FamilyList`, `TrailDescription`, the ahead lines of the recording card: each becomes a section, unchanged inside
- A pure function resolving, for a sport, a card and the switches, the head and the shown sections: tested first

**Acceptance criteria:**
- [ ] With the defaults, each of the three cards shows the same content in the same order as before this change
- [ ] The resolver leaves out a section whose condition cannot hold for the subject, and keeps one that is only empty
- [ ] The resolver, with the head's feature off, returns the first head-capable shown section; with none, no head
- [ ] Turning Elevation off removes the graph from the three cards, and the cards still collapse and open
- [ ] A recording with no trail and no point yet shows the graph's empty state in place
- [ ] A section made to throw in a test leaves the other sections rendered
- [ ] Device: the three cards look and move as before with every feature on
- [ ] Device: with Elevation off, a recording's collapsed card shows the next head-capable section and the map's controls sit above it

**Out of scope:**
- Editing the order, the head or what is hidden: T-161
- Choosing the Stats tiles: T-162
- Splits as a section: T-164
