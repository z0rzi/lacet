---
status: open
blocked_by: [05]
final_check: true
---
# 06: final check on the phone

**What to build:** one device check of the integrated build, after the last code review, with a
check plan copied from this body (`.claude/skills/device-check/BRIEF.md`).

Before the new build is installed: note the count of activities on the phone, and one activity that
has an effort and a track.

From 03 (effort is optional):

- [ ] Device: after the update, the count of activities is the one noted before it, and the activity noted shows its track and its effort
- [ ] Device: on the save form the name and Save come before Effort and Description, and a recording saved with a name alone shows no effort badge on its card and in the Activities list
- [ ] Device: `record save` with no `--effort` saves the agent's recording

From 04 (features and their switches):

- [ ] Device: Settings scrolls and its Features row opens a page listing the seven features, with a switch on Effort and on Description only
- [ ] Device: with Effort off, the save form has no effort selector and a stored activity's card has no effort badge, without a restart; with it on again both are back
- [ ] Device: with Description off, a stored activity's card shows no description; with it on again its text is back
- [ ] Device: a switch turned off is still off after the app is force-stopped and relaunched
- [ ] Device: the debug log holds a line for a feature turned off

From 05 (the family list):

- [ ] Device: a trail's card shows, under the name of a linked activity that has a description, that description on two lines at most, and a tap on it shows the activity

No waits. The owner's feel items, left owed in `docs/device-checks.md` if not done: whether the
Features page reads well and is easy to find; whether the save form feels right with Save above the
optional fields.
