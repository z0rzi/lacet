---
category: enhancement
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-12-08
from: T-132
blocked_by: [T-177]
---
# T-157: an activity records a rating and the weather

Piece 2 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). 

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Pill**, **Sport**. ADR 0005 holds: a sport is settings, never a branch.

**Triage, 2026-12-10.** Stale wording: the field registry already has a `text` input (description) and a `names` input (people), so a star input is not its first non-chip input; it holds effort, description and people. `ColumnTypes` holds only `text`, so an integer rating needs a new column type.

## Brief

**Summary:** the save form asks a rating and the weather, two features of T-132's list, and a trail shows the average rating of its activities.

**Current behaviour:** an activity stores neither. T-132's registry holds effort and description.

**Desired behaviour:**

- **Rating**, a feature on at the start: five stars on the save form. A rating of n lights stars 1
  to n; a tap on star n when the rating is n clears it. Stored as an integer 1 to 5 or null. Shown
  as a badge ("4 ★") in the badge row of the activity's card and list row.
- **A trail's rating** is the average of the ratings of its activities, to one decimal ("4.3 ★"),
  in the trail's badge row. A trail with no rated activity shows none. It is computed, never stored.
- **Weather**, a feature off at the start: one choice among sunny, cloudy, rain, snow, wind, with
  the chip selector. Stored as a stable code or null. Shown as a badge. No temperature.
- Both columns are nullable and added without a table rebuild. Both follow their feature's switch
  as T-132 defines it.

**Key interfaces:**
- The field registry of T-132: two entries more; a star input is its first input that is not a chip selector
- `EnumField` / `EnumSelector` / `EnumBadge`: weather reuses them as effort does

**Acceptance criteria:**
- [ ] Tapping star 4 stores 4 and lights four stars; tapping star 4 again stores null
- [ ] An activity with a rating shows it in its card's badge row and its list row; one without shows nothing
- [ ] A trail with activities rated 4 and 5 shows "4.5 ★"; a trail with none rated shows no rating
- [ ] Weather is absent from the save form until its feature is turned on, then offers the five values
- [ ] An unknown stored weather code reads as unknown and shows no badge
- [ ] The migration test of T-132 passes with the two columns, fixture rows reading null
- [ ] Device: a rating and a weather given on the save form show on the saved activity's card

**Out of scope:**
- Filtering or sorting by rating: T-134
- A rating given to a trail directly
