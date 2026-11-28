---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-11-18
from: "device check, 2026-11-17"
blocked_by: []
---
# T-122: an open recording card keeps its height when the ahead lines grow, hiding the climb line

**Severity** (before the migration): minor.

Seen in the device check of 2026-11-17 (release build of `9c71917`, agent session along
`DEVCHECK owed climb`, mocked GPS). The recording card was opened right after the start, while the
ahead lines read the one line "Not on the trail". Twenty metres on, they became two, "Trail end in
31 min (2.2 km)" and "Next climb in 12 min (979 m) · 79 m to climb", and the card kept its
height: the climb line sat half under the nav row (Trails, Activities, Settings) for the rest of
the walk, through "Climbing …" and "No climb left". Collapsing and reopening the card showed both
lines whole. Evidence: `.scratch/device-checks/2026-11-17/06-v24-near-start.half.png`,
`10-v24-at-end.half.png` (clipped), `card-reopened-crop.png` (after the reopen). Whether the
details could be scrolled to bring the line up was not tried.

From the source: this is D43 ([[2026-11-06-hiking-ux-design]]) as built. The open height is
measured only while the card is collapsed (`appliedOpenHeight`, `src/map/sheetSnapPoints.ts:25-28`,
used at `src/map/MapInfoSheet.tsx:64-67`), so an open card never moves on its own; D43 was ruled
that way because a content-driven height moved the sheet by itself. The fix is either an owner
ruling that reverses D43 for content that grows while open, or keeping the height and making the
grown details reach clear of the nav row by scrolling (the details' clip and scroll view,
`MapInfoSheet.tsx:139-151`, sized `nextOpenHeight - rest.height` with `paddingBottom:
rest.navRowHeight`). The off-trail line is the common way in: a recording's card opened before the
first fixes, or off the trail, reads one line.

## Ruling (owner, 2026-11-18)

D43 is reversed for content that grows while the card is open: the open card takes up its new
measured height, rather than keeping its height and scrolling the grown details clear of the nav
row. The commit that fixes it revises D43's row in [[2026-11-06-hiking-ux-design]], keeping the
reason it was first ruled (a content-driven height moved the sheet on its own) as what the fix must
not bring back.

## T-121 folded in (owner, 2026-11-18)

T-121 (after the offline map chooser, the trail card is
drawn collapsed while its pip still says open) suspects the same held open height reacting to
content that changes while the card is open: a download's progress replacing the badge. Its cause
is not traced. Its repro comes first: start a download with the trail card open and read
`sheet settled` and the pip's label. A fix that lets an open card re-snap could produce T-121's
kind of move, so the fix is done when, after any change of the open card's content (the ahead
lines growing, a download's progress, a rename), the card is drawn where its sheet's state says,
the pip's label agrees, and a `sheet settled` is written for every move. If the repro shows
another cause, T-121 is unfolded and keeps its own fix.

**Note, 2026-11-28** (scan for T-132). T-132 (features) keeps this Ticket's rule, the open card re-snaps to its measured height, and adds scrolling only past a threshold, proposed as the existing 80% cap. This Ticket goes first.

## Brief

**Summary:** An open card takes up its new measured height when its content grows or shrinks while open, and is drawn where its sheet's state says.

**Current behaviour:** the open height is measured only while the card is collapsed (`appliedOpenHeight`, used by `MapInfoSheet`), so when the ahead lines grow from one line ("Not on the trail") to two while the recording card is open, the climb line sits half under the nav row for the rest of the walk; collapsing and reopening fixes it. T-121 (folded in): after the offline map chooser, the trail card was drawn collapsed while its pip said open, suspected to be the same held height reacting to a download's progress replacing the badge.

**Desired behaviour:** per the owner's ruling of 2026-11-18, D43 is reversed for content that changes while open: the open card re-snaps to its new measured height. It never moves for any other reason, which is what D43 was ruled against. After any change of an open card's content (ahead lines growing, a download's progress, a rename), the card is drawn at its open snap, the pip's label agrees, and a `sheet settled` is written for every move.

**Key interfaces:**
- `appliedOpenHeight` / `sheetSnapPoints` (`src/map/sheetSnapPoints.ts`): an open card takes a new measurement
- `MapInfoSheet`: re-snaps on the new open point

**Acceptance criteria:**
- [ ] First, reproduce T-121: start a download with the trail card open, read `sheet settled` and the pip's label. If the cause is not the held open height, T-121 is unfolded and keeps its own fix
- [ ] Test-first on the pure height rule: an open card given a new measurement takes it. Fails today
- [ ] A collapsed card behaves as today
- [ ] D43's row in `docs/specs-archives/2026-11-06-hiking-ux-design.md` is revised, keeping the reason it was first ruled as what the fix must not bring back
- [ ] `npm run verify` green
- [ ] Device: open the recording card off the trail, walk onto it: both ahead lines stay clear of the nav row, and the pip says open

**Out of scope:**
- Scrolling the details clear of the nav row (the option the ruling set aside)
