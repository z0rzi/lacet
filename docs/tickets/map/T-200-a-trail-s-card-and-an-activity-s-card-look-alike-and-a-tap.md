---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-19
blocked_by: []
---
# T-200: a trail's card and an activity's card look alike, and a tap on a sibling reads like a tap on a child

Owner, 2026-12-19: "activity sheet and trail sheet are very similar, it's hard to understand what
we're seeing, especially since tapping on "siblings" looks the same as tapping on "children" of a
trail."

In the glossary's words: the detail **Card** of a trail and the one of a saved activity. Read here as:
the *children* are the activities listed on a trail's card, the *siblings* the other activities of the
same **Family**, listed on an activity's card.

Wanted: a glance at the card says whether it shows a trail or an activity, and a tap in the family's
list makes plain where it leads: from a trail down to one of its activities, or from one activity
across to another.

## What the code shows (2026-12-19, read, not checked on the phone)

What the two cards share:

- The same build: `TrailInfoSheet` (`src/trails/TrailInfoSheet.tsx`) and `ActivityInfoSheet`
  (`src/activities/ActivityInfoSheet.tsx`) both draw `CardTitleRow`, `CardSummaryRow`, then
  `CardSections`, with the elevation graph as the head of both by default. Nothing on either says
  "trail" or "activity": no word, no icon, no colour of its own.
- The same list: `LinkedActivitiesSection` (`src/card/LinkedActivitiesSection.tsx`) draws one
  `FamilyList` on both, under the same "Completed N×" heading, with the same rows. A row's tap is the
  same call on both, `select('activity', id)` (`src/map/MapScreen.tsx`).
- Close names: an activity on a trail is named "{Sport} along {trail}" by default
  (`src/activities/defaultName.ts`), so its title repeats the trail's.

What tells them apart today:

- the summary row: difficulty and the intended sport on a trail, the activity's badges and its date
  on an activity;
- the Stats tiles: an activity adds Duration and Average pace;
- the outlined "View linked trail: {name}" button above an activity's list, in the trail colour;
- in the list, the accent outline around the row of the activity shown, on an activity's card only;
- the pill: distance and gain for a trail, the date for an activity.

One difference in the move itself: `MapInfoSheet` collapses the card when the map's mode changes. So a
child's tap (trail to activity) should collapse it, and a sibling's tap (activity to activity) should
leave it open with its content swapped.

## Past decisions this touches

- D115 (`docs/specs-archives/2026-11-11-overview-on-map-design.md`) put the same family list on both
  cards, the shown activity's row marked. This wish may revise it.
- D111, same spec: one selection, no back-stack, and the activity's card keeps "View linked trail".
- T-161 lets the walker reorder and hide a card's sections, the linked activities among them, so what
  tells the two cards apart cannot rest on a section's place alone.

## Open decisions

- Settled (owner, 2026-12-20): wanted, in a session of its own.
- What marks a card as a trail's or an activity's at a glance (a word, an icon, a colour, its title), in a part T-161 can neither move nor hide: *worth more brainstorming*
- Whether an activity's card keeps the whole family's list, which revises D115, or only the way to its trail: *worth more brainstorming*
- How a tap shows where it leads, down from a trail to an activity or across to a sibling: the row's look, the card's move, or both: *worth more brainstorming*
- Whether the default name "{Sport} along {trail}" stays the title on a card opened from that trail: *fine for grilling*
