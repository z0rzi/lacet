---
category: bug
size:
triage: rejected
priority: now
origin: owner
filed: 2026-11-25
blocked_by: []
---
# T-127: a trail just added is missing from the map with the other trails, and once deselected it is gone from the map

Seen by the owner on 2026-11-25, on the phone: "if I add a new trail, it's not visible along with
the other trails on the map. It gets automatically selected when I add it, but then whenever I
click on the background of the map it deselects it and it's not there anymore. It is still there
in the list though."

Steps: import a trail (GPX, `src/trails/importTrail.ts`, which calls `trailsStore.addTrail` and
selects it); the map shows it as the selection; tap the map's background. Seen: the trail leaves
the map. Expected: it stays among the overview's lines, like every other saved trail. Whether a
relaunch brings it back is not known.

This breaks the overview spec (`docs/specs-archives/2026-11-11-overview-on-map-design.md`): D120,
the overview geometry is written at insert (`inputToInsertValues`, `src/data/trails/mapping.ts:69`);
D138, a save shows on the map within half a second (its Verification 13); D132, the selected item
leaves the overview only once its route has loaded and comes back when deselected.

Read from the code, not checked: `addTrail` inserts the row with its overview columns, then reloads
the store through `commit()` (`src/store/trailsStore.ts`), so the new row should reach
`overviewItems` (`src/map/overview/overviewItems.ts`) with its geometry. So the loss is supposed to
be further down: the lines file written by `useOverviewFile` / `createOverviewFileWriter`
(`src/map/providers/mapbox/useOverviewFile.ts`, `overviewFiles.ts`), the source not picking up the
new file, or the selection's left-out key (`lineFocus.ts`, fed by `loadedRoute` from
`MapCanvas.tsx`) not being given back on deselection. None of these is confirmed.

Where the dig starts: the debug log right after an import and a deselection (an `overview file
write failed` or `overview derivation failed` entry); then on the phone, whether the trail returns
after a relaunch, which splits a data or store problem from a file or source refresh problem.

## Investigation, 2026-11-25

Reproduced on the owner's phone, build 9420f89 (code identical to master at 14b92a2): the trail
imported at 15:38 from Telegram ("Open with", a `VIEW` intent), id 436, selected, then deselected.
Selected, its route is drawn in full; deselected, nothing of it is left on the map.

Cause: **the map's Trails layer was off**, as `overviewToggles: { trails: false, activities: true }`
in the persisted map store (`onfoot-map`) shows. With trails hidden, an activity linked to a trail
is drawn in its place (`shownClasses` in `lineFocus.ts`, D104), in the activity colour (pink,
`#E91E63`). So the lines read as "the other trails" were the owner's activities on those trails; a
trail with no activity yet has nothing to stand in for it, and its own line (purple, `#9C27B0`) and
pin are hidden with the layer. A selection is drawn by the route overlay whatever the toggles, which
is why the new trail showed until deselected.

Evidence: the snapshot's trail 436 holds an overview geometry and a start, like the 15 others; the
debug log shows `overview loaded {"trails":16,...}` right after the import, then `overview pins
written {"pins":18}` throughout: the 18 activities, no trail pin. Turning Trails on in the layers
sheet drew trail 436's purple line and its `6.2 km` pin
(`.scratch/device-checks/2026-11-25/17-t127-trails-on.half.png`, not kept in the repo); the toggle
was turned back off afterwards.

Ruled out: the overview columns at insert, the store reload after `addTrail`, the lines file (it
held 16 trails), the left-out key after deselection. Not known: when or how the Trails layer was
turned off; toggle changes are not logged.

## Rejected

Works as intended: the Trails layer was off, so linked activities stood in for their trails and a new trail with none showed nothing; rejected on the owner's word, 2026-11-25.
