---
status: open
blocked_by: [03]
---
# 05: People's row opens the page of companions, to rename, merge and delete

**What to build:** on the Features page, the People row opens a page listing the companions with
their count of activities, its switch still working beside it. Each companion's menu renames it, in
a sheet whose box stays above the keyboard (a name another companion holds asks to merge), or
deletes it after saying how many activities it leaves. The activities shown everywhere follow at
once. A device check can never confirm one of these on a real companion. The spec's "The People
feature" (its row), "Storage" (rename, merge, delete), "The names' chips and the page of names",
"The stores" and "The check hook and the device-check toolkit" (the delete guard) hold the
decisions.

- [ ] `SettingsRow` has a trailing kind for a feature with a page: a pressable row labelled "Open People" and, beside it, a switch labelled "People" with its state; the People row opens the People page, with People on or off
- [ ] The page of names renders through `ListScreen`: each name as an `EntityListItem` with "n activities" and its actions menu (through the shared hook), sorted by key, and its empty message; it imports nothing of companions or People
- [ ] On the real-SQLite harness: a case-only rename keeps the companion, its links and the new spelling; a rename onto another's name writes nothing and answers that id; a merge leaves each activity that had either with the one left, once, and the other gone; a merge into itself is refused; a delete removes the companion and its links and keeps the activities
- [ ] Rename opens a `ModalSheet` with a `BottomSheetTextInput`; Rename is disabled while the trimmed name is blank or unchanged; an answer "taken" shows the "Merge companion" Alert quoting both names
- [ ] Delete shows the "Delete companion" Alert quoting the name and giving the count; Cancel changes nothing on either; a failed change shows a toast, leaves the list as it was and logs an `error` line
- [ ] After each change the activities store's republish runs and the companions store reloads through its version; each change logs an `info` line in `settings` with the id and the count, never a name
- [ ] The device-check delete guard refuses to confirm a "Delete companion" or "Merge companion" dialog quoting a name that is not `DEVCHECK `-named, with a test of each
- [ ] `npm run verify` is green
