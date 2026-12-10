---
category: enhancement
size: M
triage: ready-to-implement
priority: later
origin: owner
filed: 2026-12-08
from: T-132
blocked_by: []
---
# T-159: an activity carries tags, picked from chips

Piece 4 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). 

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Sport**. ADR 0005 holds: a sport is settings, never a branch.

**Note, 2026-12-08** (scan for T-158, owner): the tags to tap are chips, like T-158's names. The glossary's **Pill** is the status strip at the top of the map, and these are not it.

**Triage, 2026-12-10.** Much of the shape is built by T-158: `src/namedChoices/` (`NamesPage`, `NameChips`), `NAMED_LINKS_PAIRS`, `LINKS_FIELDS`. What is still companion-only (`companionsStore`, `companionChanges`, `companionsRepository`, the People page) is generalized for tags, not copied.

## Brief

**Summary:** the save form asks tags as chips, on the components T-158 built for people.

**Current behaviour:** an activity has no tag. T-158 holds the chips, their ordering and the page of names for companions.

**Desired behaviour:**

- **Tags**, a feature off at the start. On the save form, wrapping chips with the same rule as
  people: the 3 most recently used first, then the most used over the last 60 days (ties to the most
  recent), 10 chips at most, then a "+" chip. A selected one always shows, even outside the 10.
- "+" adds a tag as it adds a companion. Tags have their own table and join table.
- The activity's card has a tags section, and the Features page's Tags row opens the same page of
  names as People: rename, merge on an existing name, delete with the count.
- What T-158 wrote for companions is made to serve both: one chips component, one ordering
  function, one page of names. Nothing is copied.

**Acceptance criteria:**
- [ ] The tags chips follow the ordering test of T-158 through the same function
- [ ] A tag created with "+" on one activity is among the first three chips on the next save
- [ ] Rename, merge and delete behave for tags as they do for companions
- [ ] No component or function exists twice, once for people and once for tags: the duplication gate is green with no new exemption
- [ ] Turning Tags off hides the chips and the section and keeps the stored links
- [ ] Device: with Tags on, tags given on the save form show on the saved activity's card

**Out of scope:**
- Filtering by tag: T-134
- Tags on a trail
