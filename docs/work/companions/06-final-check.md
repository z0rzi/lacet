---
status: open
blocked_by: [04, 05]
final_check: true
---
# 06: final check on the phone

**What to build:** one device check of the integrated build, after the last code review, with a
check plan copied from this body (`.claude/skills/device-check/BRIEF.md`). Every companion the
check creates is `DEVCHECK `-named.

Before the new build is installed: note the count of activities on the phone.

From 02 (storage):

- [ ] Device: after the update, the count of activities is the one noted before it
- [ ] Device: `record save --with "DEVCHECK Ana" --with "DEVCHECK Ben"` saves the agent's recording, and the hook's cleanup removes both companions afterwards

From 03 (display):

- [ ] Device: that activity's card shows "Who was there" with both names after the description, and its row in the Activities list reads "with DEVCHECK Ana, DEVCHECK Ben"
- [ ] Device: with People off, the card and the row show no company, without a restart; with People on again both are back

From 04 (the save form):

- [ ] Device: the chips wrap, a tap selects, "+" opens a text box whose suggestions stay visible with the keyboard open, and Enter on a new `DEVCHECK` name adds it selected; the saved activity shows it
- [ ] Device: a name typed in capitals with an accent ("DEVCHECK ÉLODIE" with "DEVCHECK Élodie" known) selects the existing chip and adds none

From 05 (the People page):

- [ ] Device: the Features page's People row dumps as two nodes, "Open People" and the "People" switch, and the first opens the page with each companion's count
- [ ] Device: the rename sheet's text box stays above the keyboard
- [ ] Device: renaming one `DEVCHECK` companion to another's name asks to merge, and after Merge an activity that had both lists the one left once
- [ ] Device: deleting a `DEVCHECK` companion asks with its count, and its activities stay, without that name
- [ ] Device: names sort with "DEVCHECK Élodie" among the E's
- [ ] Device: the debug log holds the merge and the delete with no name in them

No waits. The owner's feel items, left owed in `docs/device-checks.md` if not done: whether the
chips put the usual company where the thumb expects it; whether adding a name with "+" feels natural
with the phone's keyboard.
