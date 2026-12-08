---
status: open
blocked_by: [02]
---
# 04: People's row opens the page of companions, to rename, merge and delete

**What to build:** on the Features page, a tap on the People row opens a page listing the companions
alphabetically with their count of activities, the switch staying at the row's end. Each row's
actions menu renames (in a sheet; a name that is another companion's asks to merge them) or deletes
(asking with the count of activities it leaves). The activities shown everywhere follow at once.
The page knows nothing of companions, for T-159. The spec's "The People feature", "Storage", "The
names' chips and the page of names", "The stores" and "Failure modes" hold the decisions.

- [ ] A feature declares whether it has a page; `SettingsRow` has a trailing kind with a switch and a chevron on a pressable row, and the People row opens the People page; the page opens with People off too
- [ ] The page of names renders each name with "n activities" and an actions menu, sorted case ignored, and its empty message with none; it imports nothing of companions or People
- [ ] Rename to a free name changes the name everywhere; a rename that changes only the case keeps the same companion with the new spelling; the Rename button is disabled while blank or unchanged
- [ ] Rename to another companion's name asks to merge; on Merge, in one transaction, the links are copied with insert-or-ignore and the renamed companion and its links are deleted: an activity that had both lists the one left once
- [ ] Delete asks with the count of activities; on Delete, the companion and its links go in one transaction and the activities stay
- [ ] Cancel on either confirmation changes nothing; a failed change shows a toast, leaves the list as it was and logs an `error` line
- [ ] After each change the companions store reloads and the activities are republished; each change logs an `info` line with the id and the count, never a name
- [ ] `npm run verify` is green
