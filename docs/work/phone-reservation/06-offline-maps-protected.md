---
status: done
blocked_by: [05]
---
# 06: the owner's offline maps outlive a check

**What to build:** On the copy, deleting a trail or its offline map leaves the owner's maps on the phone. Maps downloaded
on the copy can be deleted there, and the rest of them go on the way back.

- [x] On the copy, deleting a map that was on the phone before the copy does nothing, and the trail's delete still succeeds
- [x] A map downloaded on the copy can be deleted there
- [x] After the way back, the maps downloaded on the copy are removed and the owner's are all there
- [x] A removal that fails, or an app killed before it, is tried again at each launch until done
- [x] Off the copy, deleting a trail deletes its maps as today
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, from Task 05: the ids of the owner's maps can be a file in the copy's folder, written before the mark is set (`markCopyOpen`).
- 2026-12-19, decided by the agent: on the copy, downloading or resuming one of the owner's maps is refused too, since a download deletes the present one first. Undo: the `OWNERS_PACK` throws in `offlineMaps.ts`.
- 2026-12-19, decided by the agent: no copy is made when the offline maps cannot be listed, the cause given in the reply. Undo: `listedPacks` in `makeCopy.ts`.
- 2026-12-19, decided by the agent: the way back waits 2 s at most for the removal, and the next launch finishes it. Undo: `MAP_REMOVAL_BOUND_MS` in `goBack.ts`.
- 2026-12-19, decided by the agent: no download starts between a change of side and its restart, and the owner's download of an id waits for the leftover of that id to be gone. Undo: the first two checks of `downloadPack` in `offlineMaps.ts`.
- 2026-12-19, decided by the agent: in a build with check hooks, the offline calls run one at a time. Undo: `inTurn` in `offlineMaps.ts`.
- 2026-12-19, known gap: with a build that knows no copies installed over an open copy, a map the owner downloads under an id a check had used would be removed by the next build that knows them.
