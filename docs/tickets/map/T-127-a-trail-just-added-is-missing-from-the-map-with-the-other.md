---
category: bug
size:
triage: needs-investigation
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
