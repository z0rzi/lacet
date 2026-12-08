---
status: open
blocked_by: [01, 02]
---
# 03: an activity saves without an effort, and Save comes before the optional fields

**What to build:** the walker names the activity and taps Save; effort and description sit below
Save and are both optional. An activity saved without effort shows no effort badge. Every activity
stored before the update keeps its effort, its text and its track. A device check can save with no
effort from the command line. The spec's "The save form", "Storage" and "The check hook" hold the
decisions.

- [ ] A migration makes `activities.effort` nullable by rebuilding the table, every row copied with every column; the worker has read the installed migrator's source and the migration's statements run in one transaction
- [ ] Task 01's replay test passes over the new migration, its fixtures inserted before the rebuild, and afterwards a row with a null effort can be inserted
- [ ] A test fails when a registry field has no column of its declared type, nullable, on the migrated `activities` table
- [ ] Effort is `Effort | null` through the activity's types, its row mapping and the form's values; a null column maps to an activity with no effort and back
- [ ] On the save form the order is the stats, the sport, the name, Save, the fields, Discard
- [ ] Save is enabled whenever the name is not blank and nothing is in flight; the hint under a disabled Save says a name is needed and no longer names effort
- [ ] Saving with a name and no effort stores a null effort, and that activity's card and list row show no effort badge
- [ ] The `record-save` hook saves with no effort when none is given, and still refuses a value that is not an effort
- [ ] The toolkit's `record save <name>` sends no effort when `--effort` is absent, and the device-check skill's command table says so
- [ ] `npm run verify` is green
