---
status: open
blocked_by: [01, 02, 03, 04]
final_check: true
---
# 05: final check on the phone

**What to build:** one device check of the integrated build, after the last code review, with a
check plan copied from this body (`.claude/skills/device-check/BRIEF.md`).

From 01 (the reader):

- [ ] Device: after an `adb install -r` of the build, the next `devcheck labels` answers without a manual force-stop, and stderr shows the one restart
- [ ] Device: a `labels` taken while a toast is up (after deleting a `DEVCHECK ` trail) answers with a tree

From 02 and 03 (`native-errors`):

- [ ] Device: on a clean launch, `devcheck native-errors` exits 0 and prints a start time within seconds of the app's launch

From 04 (`type`):

- [ ] Device: `devcheck type 'a b'` on the map refuses saying what has focus, and no recording starts
- [ ] Device: after tapping the trail form's description field, `devcheck type 'a b'` types into it. This shows the reader reports a tapped field as focused

Waits: the replug case of T-112 needs the cable pulled and plugged back, which is the owner's
hands. If it is not done, it is left owed in `docs/device-checks.md`.
