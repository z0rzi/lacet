---
status: open
blocked_by: [03, 04]
final_check: true
---
# 05: final check on the phone

**What to build:** one device check of the integrated build, after the last code review, with a
check plan copied from this body (`.claude/skills/device-check/BRIEF.md`).

Before the new build is installed: note the count of activities on the phone.

From 02 (an activity keeps who was there):

- [ ] Device: after the update, the count of activities is the one noted before it
- [ ] Device: `record save --with Ana --with Ben` saves the agent's recording, and its card lists Ana and Ben after the description, and its row in the Activities list reads "with Ana, Ben"
- [ ] Device: with People off, the save form has no chip, and that card and row show no company, without a restart; with People on again both are back

From 03 (the chips and "+"):

- [ ] Device: the chips wrap on the save form, a tap selects, "+" opens a text box with suggestions, and Enter on a new name adds it selected; the saved activity shows it
- [ ] Device: Enter on a known name in another case selects the existing chip and adds none

From 04 (the People page):

- [ ] Device: People's row on the Features page opens the page, each companion with its count
- [ ] Device: renaming one companion to another's name asks to merge, and after Merge an activity that had both lists the one left once
- [ ] Device: deleting a companion asks with its count, and its activities stay, without that name
- [ ] Device: the debug log holds the merge and the delete with no name in them

No waits. The owner's feel items, left owed in `docs/device-checks.md` if not done: whether the
chips put the usual company where the thumb expects it; whether adding a name with "+" feels natural
with the phone's keyboard.
