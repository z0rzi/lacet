---
category: enhancement
size: S
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-02
blocked_by: []
---
# T-143: the trail's action menu is out of reach during a hike

Owner, after a hike (2026-12-02): "The action menu of a trail should be available during a hike.
For the last hike I did, I wanted to download the offline map after starting, because I didn't
know if I'd have connection in the middle of the woods, but I couldn't."

Wanted: while recording along a trail, the recording card offers the trail's ⋮ menu (Trail
actions), at least for downloading its offline map.

Decided by the owner (2026-12-10): the recording card's title row carries one ⋮ and no other
icon. Its two icons of today, the pencil (Change sport) and the ✕ (stop recording along this
trail), become items of that menu. Three icons side by side were ruled out. This revises D101
(the ✕ on the Along row) and bends the one-menu rule (D10, D31): the recording card's menu is
the trail's menu with the recording's own items added.

Found in the code (2026-12-02):

- While recording along a trail, `MapScreen` (`src/map/MapScreen.tsx`) shows `RecordingInfoSheet`
  (`src/recording/RecordingInfoSheet.tsx`) in the one sheet: the "Along {name}" row with the
  summary row and a ✕ (stop recording along this trail), the ahead lines, the description. It
  has no ⋮.
- Since the activity's sport (2026-12-10 reading): the title row reads "{Sport} along {name}"
  and carries a pencil (`IconButton`, opens `SportSheet` through `useSportChangeSheet`) before
  the ✕. The pencil shows with no trail followed too; the ✕ only along a trail.
- `ActionsMenu` (`src/components/ActionsMenu.tsx`) draws any `ActionItem[]`, and
  `trailActionItems` (`src/trails/trailActions.ts`) is pure. `TrailActions` holds the hooks and
  the offline layer chooser around them, so a recording menu that adds its own items needs that
  part shared, not copied.
- The ⋮ menu is `TrailActions` (`src/trails/TrailActions.tsx`: navigate to start, the offline
  items by state, edit trail, delete trail), drawn by `TrailInfoSheet` through `CardTitleRow`'s
  `actions` (map, mode `trail`) and by the Trails list (`app/trails.tsx`, `useTrailActionsMenu`).
- The hiking-ux spec rules one menu per trail, the same wherever it appears (principle 4, D10,
  D31, §4.5). The recording card's layout is D95, D98 and D101.
- The Trails list's ⋮ has no recording gate in the code, so it may already be reachable from the
  list during a recording. Not checked on the device, and not a path the owner found mid-hike.

Neighbours (scan of 2026-12-02): T-125 (the trail reversed for one recording) puts its "Reverse
trail" item in this menu, and waits on this Ticket. T-122: a download started from the open
recording card changes its content while open, a case its Brief already names. T-130: a download
that loses the network stays at its percentage, which is the mid-hike case. T-119: Delete offered
mid-hike deletes the recording's trail, which fires a second toast today.

## Open decisions

- With no trail followed the menu holds one item, Change sport: the ⋮ all the same, or the pencil alone in that case: *fine for grilling*
- The wording and order of the recording's own items (Change sport, the ✕'s "Stop recording along this trail") against the trail's items: *fine for grilling*
- Which items show while recording: all of Trail actions as in the spec's one-menu rule, or a subset (Delete and Edit trail on the trail being followed, Navigate to start mid-hike): *fine for grilling*
- Whether the menu while recording gains items of its own (T-125's "Reverse trail"), and whether the Trails list's menu shows them for the followed trail too: *fine for grilling*
- How the download's progress shows on the recording card, which has no offline badge today: *fine for grilling*
