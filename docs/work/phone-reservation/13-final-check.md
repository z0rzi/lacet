---
status: done
blocked_by: [01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12]
final_check: true
---
# 13: the phone shows it

**What to build:** The device check of the whole work, run once on the integrated build, after the last code review, with the
`device-check` skill. Each line names the Task it comes from.

- [x] Device: `reserve` restarts the app on the copy, with the owner's trails and activities there and the tag shown (05, 07, 09)
- [x] Device: after one of the owner's trails is renamed and another deleted on the copy, `release` shows the owner's data and settings as a snapshot taken before `reserve` holds them (05, 08)
- [x] Device: the owner's offline map of the trail deleted on the copy still opens after `release`, and a map downloaded on the copy is gone (06)
- [x] Device: after `am crash` on the copy, with a recording live, the background restart and the reopened app are both on the copy (04, 05)
- [x] Device: a second session waits an hour or more in the queue, is woken when the first releases, and its code works (02)
- [x] Device: a holder silent for ten minutes loses the phone to the first in the queue, which finds it clean (01, 02, 07)
- [x] Device: the tag sits at the top of the map, a list, a form and an open sheet, and a screen's other labels keep their bounds (09)
- [x] Device: a touch on the tag's button, sent as raw input, takes the app to the owner's data, and the holder's next command says the owner took the phone back (03, 09)
- [x] Device: the same touch during a moving `walk to` ends the walk, and the phone is on real GPS and stays there: no `LocationService` of `io.appium.settings` in `dumpsys`, and the debug log says `fake position stopped` with `wasRunning: true` (09)
- [x] Device: the same touch while `devcheck build` compiles stops the build within about 15 s, and the app is not installed over (09)
- [x] Device: an activity saved on a copy thrown away is listed by `recover`; it is not added, the owner's data staying as it is (10)
- [x] Device: `build` over an app on the copy leaves it on the copy, and `state` names the new build (07)
- [x] Device: with the app on a copy, the same APK installed over it with `devcheck adb install -r` has `clear-selection` refused, and accepted again after `state` (08)
- [x] Device: three changes of side in a row, each way: after each restart the map draws, the offline maps are listed, a write goes through, and the debug log and logcat show no crash and no "database is locked" (05)
- [x] Device: going back while a map downloads on the copy leaves no such map, right after `release` and after one more relaunch (06)

**Read in the source only, so look at it here (05).** The restart in place (`reloadAppAsync`) in a release
build; the old database connection, which may outlive the restart; a setting written just as the app
restarts (move the map right before a change of side); the hook's reply reaching adb before the restart; the
8 s limit of a hook's reply against the owner's real database.

**Same for the maps (06).** The map SDK says a delete succeeded even when it did not, so believe the list
(Settings, Offline maps), never the toast. The owner's maps are listed on both sides of a restart and draw
in airplane mode after `release`.

**Same for the hand-over (07).** How long `reserve` takes on the owner's real data, and that the cause is
printed when a copy fails. The phone's own shell running the toolkit's lines that read `side.json` and empty
the hook folder. A `build` stopped half-way leaving no Gradle and no install behind.

**First of all, the line that reads the side (08).** The toolkit reads `side.json`, its time (`date -r FILE`
with a format) and the install's (`dumpsys package`, `lastUpdateTime`) in one line of the phone's shell. If
the phone's `date` does not take it, `reserve` and every command that needs the copy are refused: check it
before anything else. Note how long a `tap` takes with it.

**Same for the way back (09).** What Android answers for the charger, as far as it shows with the cable in
(the unplugged opening is the owner's own check). The built APK's manifest names `io.appium.settings` under
`queries` (`aapt2 dump xmltree --file AndroidManifest.xml <apk>`). The line that sends a fix, on the phone's own shell. The tag
over the bottom sheets, and what the menus and system dialogs do to it.

**Same for the touches (review).** `tap`, `drag`, `zoom` and `type` go through a line that asks the phone for
the side first: they work as before, and a drag or a pinch still moves smoothly. After an agent's `release` of
a phone left on a fake position, the debug log says `fake position stopped`.

**Same for `recover` (10).** Reading a kept copy in memory (`serializeSync`, `deserializeDatabaseSync`) on the
phone: how long one copy takes, against the 8 s limit of a hook's reply. The names it lists are the owner's:
they stay out of the report.

**The snapshot of the owner's data.** `snapshot` needs a reservation, which puts the app on the copy.
Reserve, send the `go-back` hook through `devcheck adb`, take the snapshot, and keep a checksum per table and
one of the preferences (the skill's Rules), never the files. Release, then reserve again. Do the same at the
end and compare.

**Order and waits.** The holder needs a running command to keep the phone for the queue's hour:
`devcheck adb shell sleep`, in the background. The long queue wait runs beside the other checks of the same reservation: about an
hour, the only long wait. The seven days and the ten minutes are covered by tests with a fake clock; the ten
minutes of silence are also waited once, during the queue's hour.

**The owner's checks** are in the plan, under User checks. This Task does not claim them.

## Run notes

- 2026-12-19, checked on one build, `445860a6`, in two parts by two agents. Every line above is confirmed, no
  defect found. The owner's data was the same before the install and at the end: 74 sums, the preferences included.
- The queue was shown with one session on both sides: the holder and the four waiters were one agent's. Two
  sessions are held by the reservation tests, which run two real processes.
- Measured: `reserve` 2.7 s; a change of side 0.4 to 0.6 s; `recover` about 0.1 s a copy; a `tap` 1.9 s; the
  touch to the build's end 9.9 s, to the walk's end 1.4 s; the silent holder's phone lost after 10 min 2 s; the
  waiter's hour 60 min 17 s, its code 3 s after the phone was free.
- Not shown: a pinch (T-118), the cause printed when a copy fails (T-203), the owner's maps drawn without network
  (the skill leaves the phone's settings alone). They are in `docs/device-checks.md`.
- 2026-12-19, asked by the owner: the phone was kept awake on USB during the check, and the setting put back after.
