---
category: enhancement
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-12-08
from: T-132
blocked_by: []
---
# T-158: an activity records who was there, picked from chips

Piece 3 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). It takes T-13's content. T-144 (the learned estimate) waits on it for its companions.

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Sport**. ADR 0005 holds: a sport is settings, never a branch.

**Note, 2026-12-08** (scan for T-158, owner): the names to tap are chips, like the effort's chips. The glossary's **Pill** is the status strip at the top of the map, and these are not it.

## Brief

**Summary:** the save form asks who was there, as chips to tap, and the companions are kept, shown and managed.

**Current behaviour:** an activity stores no one.

**Desired behaviour:**

- **People**, a feature on at the start. On the save form, under "Who was there", wrapping chips,
  one name each: the 3 most recently used first, then the most used over the last 60 days (ties to the most
  recent), 10 chips at most, then a "+" chip. A selected one always shows, even outside the 10.
- A tap on a chip selects or unselects. A tap on "+" turns it into a text box in place, which
  suggests the known names as one types; Enter creates the companion already selected. A name that
  exists, case ignored, selects that companion and creates no duplicate. An empty name does nothing.
- Companions have their own table, and a join table to activities. Deleting an activity removes its
  links only.
- The activity's card has a "who was there" section listing the names, placed after the description
  until T-160 makes it a section of the list. A list row gains a line "with Ana, Ben +2": two names
  at most, then the count of the others.
- The Features page's People row opens a page listing the companions with their count of
  activities: rename (a rename to a name that exists merges the two, after a confirmation) and
  delete (after a confirmation giving the count of activities it leaves).
- The chips and the page are written to be shared: T-159 is their second user.

**Key interfaces:**
- The field registry of T-132: its first field stored outside the `activities` columns
- `EntityListItem` / `EntitySummary`: the "with ..." line is one more summary line, on the activity row only
- A pure function ordering the chips from the uses of each name and the date: tested first

**Acceptance criteria:**
- [ ] With 14 companions, the form shows 10 chips and "+": the 3 last used first, then by use over 60 days
- [ ] A companion used only once, on the last activity, is among the first three
- [ ] A selected companion outside the 10 still shows as a chip
- [ ] "+", a new name and Enter creates the companion and selects it; an existing name in another case selects the existing one
- [ ] A saved activity lists its companions on its card and shows "with A, B +n" in its row; one with none shows neither
- [ ] Renaming a companion to an existing name merges them: activities that had either have the one left, once
- [ ] Deleting a companion removes it from every activity and leaves the activities
- [ ] The migration test passes with the two tables
- [ ] Turning People off hides the chips, the section and the row line, and keeps the stored links
- [ ] Device: the chips wrap, a tap selects, "+" adds a name, and the saved activity shows them

**Out of scope:**
- A pace number per companion, company in the start sheet: T-144
- Filtering by companion: T-134
