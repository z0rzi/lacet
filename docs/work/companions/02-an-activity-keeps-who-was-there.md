---
status: open
blocked_by: [01]
---
# 02: an activity keeps who was there, picked from the known names' chips

**What to build:** the save form asks "Who was there" with a chip per known companion, tapped to
select or unselect; the saved activity's card lists the names after the description, and its row
reads "with Ana, Ben +2". People is a feature with its switch, on at the start, that hides all of
it. A device check saves with companions from the command line, which is also how the first names
exist before Task 03 brings "+". The spec's "The People feature", "Storage", "The field registry",
"Showing an activity", "The stores" and "The check hook" hold the decisions.

- [ ] Migration 0012 adds `companions` (with a unique `name_key`) and `activity_companions` (with a unique index on the pair); the replay test passes to 0012 over its fixtures, and refuses a duplicate pair and a duplicate key
- [ ] The matching key of a name (trimmed, lower-cased in JavaScript) is one pure function in the named choices module, tested first: "Élodie" and "élodie" share a key
- [ ] The registry's storage part has a links kind beside the column kind; `people` is a links field whose value is a list of names; column fields read and write as before
- [ ] People is in the feature list after Description, with a switch, on at the start; its Features row shows the switch
- [ ] Saving an activity inserts each name with no companion of its key, then the links, inside the save's one transaction; deleting an activity deletes its links in its transaction
- [ ] The overview rows and `getActivity` carry each activity's names, in alphabetical order, case ignored
- [ ] `activityShows` gives the names and the "with" line (none, "with Ana", "with Ana, Ben", "with Ana, Ben +1"), and nothing with People off
- [ ] The save form shows, with People on, the known companions as chips under "Who was there" that toggle on a tap, and Save passes the selected names; with People off, no chip and no names saved
- [ ] The companions store loads the companions with their counts and the start dates of their activities, and reloads after a save; a failed load keeps the previous list and logs a `warn` line
- [ ] The activity's card lists the names after the description; its row in every list has the "with" line; neither shows with no name or with People off
- [ ] `record-save` saves the names it is given; the toolkit's `record save --with Ana --with Ben` sends both, and the device-check skill's command table says so
- [ ] `npm run verify` is green
