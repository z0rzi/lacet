---
status: open
blocked_by: [01, 02, 03, 04, 05, 06, 07, 08, 09]
final_check: true
---
# 10: final check on the phone

**What to build:** one device check of the integrated build, after the last code review, with a
check plan copied from this body (`.claude/skills/device-check/BRIEF.md`).

From 01 and 02 (storage, cards and rows):

- [ ] Device: after the migration, every activity and trail already on the phone shows as a hike, in the lists and on its card
- [ ] Device: an activity saved as a run shows the runner's icon in the Activities list and "Run" before its name on its card

From 03 (the jump rule):

- [ ] Device: a mock walk at the toolkit's fast pace records every fix, and a mock jump of several hundred metres in a few seconds is rejected in the debug log

From 04 (the start sheet):

- [ ] Device: ▶ opens the start sheet; closing it leaves no session and the ▶ button back
- [ ] Device: with a trail imported as a run shown on the map, the sheet opens on Run; with no trail shown, on the last sport used
- [ ] Device: "Start now" starts the recording, and after a force-stop and relaunch the recording is back with its sport

From 05 (the title line):

- [ ] Device: the recording card's details open on "Hiking along <trail>", and on "Hiking" with no trail followed
- [ ] Device: the pencil reopens the sheet, choosing Run changes the title line to "Running", and selecting another trail afterwards leaves it on "Running"

From 06 (the save form):

- [ ] Device: the save form opens on the recording's sport and on the name "<Sport> along <trail>", the name follows a change of sport, and stops following once typed over
- [ ] Device: the hike changed to a run and saved shows as a run in the list and on its card

From 07 (the trail form):

- [ ] Device: importing a GPX shows the Sport row on the last sport used, and "Edit trail" changes a trail's intended sport and its row's icon

From 08 (the estimate):

- [ ] Device: a mock ride along a trail shows the trail-end and climb lines with distances and no time, and a mock hike shows them with times

From 09 (pace or speed):

- [ ] Device: a ride's pill shows km/h and a hike's /km; a tap during the ride switches it, and the next hike is still on /km

Waits and the owner's feel items, left owed in `docs/device-checks.md` if not done: whether the
start sheet gets in the way of a quick start; a real ride with a descent above 36 km/h recorded
whole; on a real run, a believable moving time from the first kilometre.
