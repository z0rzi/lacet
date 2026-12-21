# Pending device checks

A finding can be closed on the code while still carrying a visual or runtime claim no device has
confirmed; that caveat then lives inside the closed finding's own note, where no ticket surfaces
it. This file is the one place that lists such a claim — both the ones still waiting and the
residue a completed check could not reach. Ticket names below predate 2026-11-06 and keep their
prefix (`IDEA-18` is `T-18`).

- **ERR-1 and ERR-2** were checked on a device on 2026-10-10, and ERR-2's distinct "no route"
  message on 2026-10-26; the evidence sits in their own notes in the authoritative document. One
  fragment stays unobserved: whether `stopLocationUpdatesAsync` ever fails in practice (it has not
  been seen to).
- **ARCH-3** (row 10, ticket 2, `d08668c`) was checked on the device on 2026-10-12. `normal` is
  north-up and flat with the puck centred; `compass` tilts and rotates heading-up while holding the
  puck at the same screen point, and Mapbox's `LocationCompassEngine` registers the rotation-vector
  sensor on entry and unregisters it on exit — `FollowWithHeading` reaching the native layer. A
  manual pan clears follow. No `UserTrackingMode` error in logcat. The port has since stopped
  speaking Mapbox's words (`PROP-2`): it carries `position` / `positionAndBearing`, the Mapbox
  adapter maps them to `normal` / `compass`, and `course` is gone. **Unobservable**: the 2D/3D
  `content-desc` cannot be read while compass-follow animates — `uiautomator dump` returns `could
  not get idle state` and can serve a stale file, so that label is evidence only in a screenshot.
- **Not enough disk space for an offline download** is implemented but never checked on a device:
  it would mean filling the phone's storage. The refusal writes a debug-log entry with the needed
  and free bytes, so a field occurrence leaves evidence.
- **ERR-4, ERR-5, ERR-8** were checked on 2026-10-26 on every path a device reaches: the
  recording-tap toast, a cancelled pick doing nothing, and the Trails and Activities tabs and the
  offline maps list refreshing on focus. What needs a forced failure stays unobserved: ERR-4's pack
  registered after a failed launch-time load, ERR-5's alert for a rejecting picker, ERR-8's failure
  toast on a read error.
- **Map twist** (the north button after a two-finger rotation): `adb` cannot inject multi-touch on
  this phone (`sendevent` is refused by SELinux), so any rotation check is the owner's.
- **IDEA-17, the fix gate** (`feat/fix-gate`, [[2026-10-27-fix-gate-design]]) is built and
  unit-tested, never run on a device. Two checks are owed, both in the spec's "Device check": a
  2-minute indoor standstill (no segment longer than ~50 m, `droppedAccuracy > 0` in at least one
  `fix batch`), and a walk of known length under open sky (distance within ~5 %, `droppedJump` 0 or
  near it). The four constants are reasoned, not calibrated; the new `fix batch` fields are what
  calibrates them. The standstill was run on 2026-11-14 (release build installed 2026-11-13, real
  GPS, phone still on its cable, 2 min 13 s) and is inconclusive: the recording read 0 m, but only
  two deliveries arrived, both at 3 m accuracy, so `droppedAccuracy` stayed 0 and rule 1 never
  fired. It is still owed, somewhere the GPS is poor. The open-sky walk is still owed.
- **The 2026-11-01 batch** (PROP-41, PROP-40, PROP-6, FIELD-35, PROP-42, PROP-39, PROP-2, PROP-3)
  was checked on the device on 2026-11-02, release build. Confirmed: a re-imported GPX lists `d'`
  and `&`; deleting a linked trail with its activity selected logs no `linked trail not found`
  and a rename updates the "View linked trail" label; the five area chips filter, all off shows
  "No entry in the selected areas."; every pushed screen has a dark header in dark scheme; the
  free-mode `app active` entry reads `sheetTop: 0`; the follow cycle and pan-cancel behave as
  ARCH-3 saw them; logcat holds no `No image holder data` across cold starts. Found and filed:
  `PROP-43` (status bar stale after a live scheme switch) and `PROP-44` (activity sheet left
  off-screen once after a trail rename). Residue, unobserved: the Share export's content under a
  filter (the code exports the unfiltered list); a single-frame flash of the controls at the old
  sheet edge, finer than the ~0.3 s screenshot interval; a late gorhom `animatedPosition` write
  after the unmount reset; the three stored `d&#039;` names, which the owner renames. The map tab's
  status bar over light Mapbox styles in dark scheme stays the owner's call, not built.
- **IDEA-18, the last camera** (PROP-46, PROP-47, PROP-48, [[2026-11-02-last-camera-design]]) is
  built and unit-tested. Checked on the device on 2026-11-17, release build of `9c71917`, on a
  process that died with the swipe (a paused agent session, so no foreground service): with the
  save-activity screen open, camera free on a framed route, rotated, then again pitched in 3D, each
  relaunch logged `launch camera` `restore` `from: true` and opened on the map with the same framing,
  pitch and heading, the North button shown. On a warm runtime (the swipe leaves the process alive,
  a running recording), checked 2026-11-24 on the release build of the T-84 fix: the reopen on the
  same pid, `cold start` with `runtimeAgeMs` 93090, logged `launch camera` `restore` `from: true`
  and opened on the route framed at the kill; following, `follow` `from: true`, on the puck from the
  first frame; no `fit requested` after either. Owed, the owner's: pan, tilt and rotate by
  hand (no gesture injection on this phone: `zoom` and `sendevent` are refused by SELinux), and no
  globe frame at any point (the launch is faster than a frame strip reaches On Foot in front).
  Unobserved by construction: the bounded wait's `warn` line (`map store hydration timed out` /
  `failed`), which needs a broken AsyncStorage.
- **T-74, the route tiers** (D83, [[2026-11-06-hiking-ux-design]]) was checked on the device on
  2026-11-09, release build. Confirmed: after a cold-start relaunch mid-recording (`launch action
  resume`), and after switching Outdoors → Default → Outdoors, the recorded track's line covers the
  trail's line and casing (slope-coloured; the plain line too, seen without a relaunch); a trail
  shown alone draws its casing, arrows and both endpoints. The trail's arrows and endpoint dots draw
  above the recorded track's line, as Mapbox draws symbol and circle layers with terrain on; D102
  keeps them there.
- **T-77, T-80, T-81 and T-82, the ahead lines on the recording card** ([[2026-11-06-hiking-ux-design]],
  D81; [[2026-11-09-walking-time-ahead-design]], D84, D85, D86, D87; review rulings D89, D91, D92)
  were checked on the device on 2026-11-09, release build of `1b6fdcf`, with mocked GPS replays
  along synthetic test trails, both schemes. Confirmed: under the Along row, two lines behind the
  flag and mountain icons, "2.0 km · 27 min left" over "Next climb in 400 m · 5 min · 40 m up",
  then "Climbing · 38 m up · 6 min to the top" on the climb and "No climb left" past it, following
  the graph's puck with every time shrinking; at the trail's end "0 m left" with no time; off the
  trail the one line "Not on the trail" behind its marker, back on → the two lines; a trail with no
  elevation profile shows no ahead lines. The personal factor: three saved 2.4 km activities walked
  at 2.5 m/s (factor 0.56) made a 1.7 km trail's start read "13 min left" and "7 min" to the next
  climb where Tobler alone gives 23 and 12, unchanged after a pause and resume, after a relaunch
  from recents and after a cold relaunch mid-recording (both logged `launch action resume`), with
  no `personal factor history read failed` line in the debug log; the owner's own history had read
  "27 min" where Tobler alone gives 26. The lines sit up to 10 m behind a walker who stops (the
  recording's 10 m minimum distance), so a stop 5 m short of the end reads "5 m · 1 min left".
  Unobserved: a fresh install reading Tobler's times (it needs an empty activity list).
- **T-79, durations in "min" and "h"** (D88, [[2026-11-09-walking-time-ahead-design]]) was checked
  on the device on 2026-11-09. Confirmed: the save-activity screen's Duration reads "3 min 02 s" and
  "20 min 46 s", the activity card's "3 min 02 s" and "4 h 14", the Activities list's lines
  "134 m · 3 min 02 s" and "16.2 km · 4 h 14", while the pill's stopwatch reads "3:01" and "16:16"
  and the banner's "Recording · 27:17". On 2026-11-17 an agent session ran past an hour: the pill
  read "1:01:25", the banner "Recording · 1:02:01" and the save screen's Duration "1 h 02".
- **T-90, climbs from steep stretches** (D93, [[2026-11-09-walking-time-ahead-design]]) was checked
  on the device on 2026-11-09, with the T-77 replays. Confirmed: on a trail climbing 40 m at 10 %
  from 400 m then rising 16 m at 2 % over 800 m, "Next climb in 400 m · … · 40 m up", "Climbing ·
  21 m up" at 600 m and "No climb left" at 860 m, on the gentle rise; on a trail with a lone 10 m
  step at 300 m and a 40 m climb at 1000 m, "Next climb in 988 m · … · 39 m up" from the start and
  "Next climb in 649 m" on the step itself, "Climbing · 30 m up" at 1100 m, "No climb left" past
  1400 m.
- **T-91, T-92, T-93 and T-94** ([[2026-11-06-hiking-ux-design]], D94–D101, §4.4): T-91 to T-93
  were seen by the owner on 2026-11-09 along `DEVCHECK climb` (T-94 came of it); T-94's summary
  row, divider and tighter title were seen on the device the same day. On 2026-11-16, in the
  phone's current scheme, in the check-hooks check ([[2026-11-15-check-hooks]]), recording along
  `DEVCHECK climb` with the card open: the Along row with "Easy · 2.0 km · 56 m gain" tight under
  it on one line, the ahead lines in the primary text with the D100 end line "Trail end in 27 min
  (2.0 km)" and the D99 climbing line "Climbing · 10 min to the top (51 m up)", and no metrics
  grid; with the trail shown alone, its graph's y-axis reads "180 m" and "160 m", apart, with no
  label over the top 20 m. Recording along `DEVCHECK owed desc` with a description set through the
  trail form, a hairline divider under the ahead lines and the description under it in the
  secondary text (Verification 21's divider). On 2026-11-17, release build of `9c71917`, along
  `DEVCHECK owed climb` (a dip, a flat, a 10 % climb, a descent): the D99 next-climb line "Next climb
  in 12 min (979 m) · 79 m to climb", "Climbing · 7 min to the top (64 m up)", "No climb left" and
  "At the trail end"; the trail card keeping its grid; the Trails and Activities rows leading their
  summary with the badge on one line; the graph puck's centre on the line near the first metre, at
  the lowest and highest points and at the last metre, whole, reaching into the card's margin; then
  in dark scheme the recording card (Along row, summary row, ahead lines, no grid) and both lists.
  On 2026-11-26, release build of `40cd38c`, in dark scheme along `DEVCHECK owed dark climb` (a
  flat, a 10 % climb, a flat) with a description set through the trail form: "Next climb in 3 min
  (180 m) · 49 m to climb", then "Climbing · 6 min to the top (34 m up)", the hairline divider under
  the ahead lines and the description under it in the secondary text. Owed, the owner's: the scrub
  cursor passing under the puck (the toolkit has no drag). Seen in passing and filed as
  [[T-122-open-card-clips-grown-ahead-lines]]: a card opened while "Not on the trail" hides the
  climb line under the nav row once the two ahead lines arrive.
- **draped-route-overlay/01, the in-tier layer order** (T-78, D83, D102)
  was checked on the device on 2026-11-10, terrain on, along a trail on two segments whose dashed
  connector crosses its own line, on builds whose arrows and dots were draped lines (items 02 and 03,
  since restored to the symbol and circle layers by D102). Confirmed for the line layers, which did
  not change: the connector's dashes draw over the line and its casing on the slope-coloured trail,
  on the same geometry imported without elevation (plain line), back on the slope-coloured one, after
  a relaunch on Default and after switching Default → Outdoors live. The slope ↔ plain switch was
  made by switching between the two trails, not within one. A connector mounting after the rest of
  its overlay (a spike handing the route its connectors 6 s late) draws over the line and casing;
  a live track resumed away from its pause point draws its late connector. The order has since
  become casing, line, connectors, arrows, endpoints (D102). **Unobservable** with terrain on: the
  markers' place among the lines, Mapbox drawing the arrows and dots above every line whatever
  their place in the style. On 2026-11-17 (`9c71917`), selecting the same two-segment trail: the
  connector's dashes over the slope-coloured line and casing once settled. **Unobservable**: the
  plain line before the slope one within that selection (the T-78 remount), as the derivation lands
  75 ms after the load and a frame strip's frames are 0.65 s apart; a smoothing change does not
  re-derive the shown route. A trail
  shown alone draws both endpoint dots over its arrows: seen on 2026-11-16 along `DEVCHECK owed
  zigzag`, a line running back and forth so its arrows cross both ends, arrow strokes passing
  under each dot and out at its rim.
- **Field diagnostics** ([[2026-11-11-field-diagnostics-design]]) was checked on the device on
  2026-11-11, on a release build of the branch, under a mock walk along a straight 1.5 km route,
  all read in Settings → Debug log. Confirmed: selecting a trail (an import) and an activity (a
  save) each writes `fit requested` (`by: select`), `route loaded`, `route derived` and `fit fired`
  with their `kind`, `points` and `ms` (T-4, T-84); three cold starts each write one `launch camera`
  (`kind: restore`) and one `puck mounted`, with no other mount in the process, and the puck is
  drawn with its heading arrow (T-84, T-89); a recording writes `heading watch` `on: true` at its
  start and `on: false` at its pause and when the app leaves the front, and a `heading sample`
  after five minutes; with the phone lying still while the mock walked, `heading stalled` was
  written once after 64 s and 78 m, and `heading resumed` when the phone was picked up (T-89).
  Not seen, none being provoked: `delivery fault`, `delivery waiting`. Owed, the owner's, in the
  field:
  - **T-4**: select a long real trail, then a long real activity, and read `route loaded` and
    `route derived`; their `ms` say whether the load or the derivation is worth deferring.
  - **T-89**: record a real walk. A healthy compass leaves a `heading sample` every five minutes
    and no `heading stalled`; when the puck's arrow freezes, the log should hold a
    `heading stalled` near that time (the compass went silent) or none (the compass still turned,
    so the fault is in the drawing), and any `puck mounted` after the cold start's.
  - **T-84**: when a launch opens on the wrong view or a route is not framed, read
    `launch camera` (which branch ran) and whether each `fit requested` has its `fit fired`.
- **The family list in the card** (overview-on-map 09, [[2026-11-11-overview-on-map-design]] D115)
  was checked on the device on 2026-11-12, release build. Two fragments stay: whether the rows read
  as rows on the white light-theme panel is the owner's look. A family of seven agent sessions
  scrolled inside the card, the nav row fixed, on 2026-11-17 in dark scheme.
- **The overview backfill** (overview-on-map 02, [[2026-11-11-overview-on-map-design]] D121) was
  checked on the device on 2026-11-12, release build. Unobserved: an `overview backfill` entry
  appearing only after a recording that was running at launch ends, since every row on the phone is
  backfilled now and a pass finds nothing to log either way.
- **The overview's lines** (overview-on-map 03, [[2026-11-11-overview-on-map-design]] D103–D107,
  D127, D138) were checked on the device on 2026-11-12, release build. The owner kept `trailLine`
  purple and set `activityLine` to one pink in both themes (2026-11-15; teal was lost among the
  map's greens and blues). Owed to the owner: pink and purple told apart side by side outdoors, on
  Satellite above all (fallback if they blur: a white casing on overview activity lines), and the
  zoom range, still to tune. Unobserved: the exact fade
  zooms (`overviewLineZoomFrom` 10 to 11; a release build shows no zoom), a saved trail showing
  within half a second (the debug log has a one-second grain, and the new trail opens selected, its
  plain line under its full dress), and at most two `overview-lines-*.json` in `files/overview/`
  (no `run-as` on a release build).
- **The overview's focus** (overview-on-map 04, [[2026-11-11-overview-on-map-design]] D108–D110,
  D114, D132) was checked on the device on 2026-11-12, release build. Owed to the owner: the dimming
  level (`overviewDimmedOpacity`, 0.55; the owner found 0.35 too dim on 2026-11-12), and that the
  selected item's plain line never blinks out before its full dress shows (D132), finer than the
  ~3 frames a second a screenshot loop reaches. A linked activity's family was checked on
  2026-11-16, in the check-hooks check: with an activity selected, its sibling activity and
  its trail drawn at full strength, the trail it no longer links dimmed, read from the pixels.
  With 317 trails seeded through `import-gpx` (about 0.6 s each) on 2026-11-17: a selection's
  `fit fired` 226 ms after its `fit requested`, its pins file (322 pins) written in 13 ms, the
  framed trail on screen by the second frame (0.8 s); the Trails toggle rewrote the pins in 8.5 and
  16.5 ms. Each import's `overview loaded` took 6 to 14 ms. Stutter is the owner's to feel.
- **The Layers menu** (overview-on-map 05, [[2026-11-11-overview-on-map-design]] D119, D124, D130,
  D135) was checked on the device on 2026-11-12, release build; the roles are right in the dump
  (radio buttons and checkboxes, each with its state). Owed to the owner: what TalkBack says.
- **The overview's pins and clusters** (overview-on-map 06, [[2026-11-11-overview-on-map-design]]
  D104, D105, D116, D117, D128, D133, D136) were checked on the device on 2026-11-12, release build,
  in both schemes. Owed to the owner: the teardrop hues and the merging distance
  (`overviewClusterCap` 17, `overviewClusterRadius` 40, both still to tune). Not checked: tags kept
  by rank (family, trails, completed, activities), as no rank conflict was staged.
- **A tap on the overview** (overview-on-map 07, [[2026-11-11-overview-on-map-design]] D112–D114,
  D126, D134) was checked on the device on 2026-11-12, release build. Unobserved: a pending fit from
  a list selection dropped by a map tap (the window is a few frames between the list tap and the
  fit), and a tap during a layer switch selecting nothing with `overview press failed` (not hit: a
  tap a tenth of a second after a switch selected normally).
- **A tap on a cluster** (overview-on-map 08, [[2026-11-11-overview-on-map-design]] D118, D126,
  D134, D135) was checked on the device on 2026-11-12, release build; the fit with follow on in 2D
  and the list sheet running under the status bar, both found then, were fixed and seen fixed the
  same day. Owed to the owner: Verification 10, tap comfort, the dimming level and cluster reach.
- **The overview after its review** (overview-on-map review, [[2026-11-11-overview-on-map-design]]
  D116, D117, D118, D138) was checked on the device on 2026-11-12, release build. Unobserved: the
  values `getClusterExpansionZoom` gives (the cap plus one for a cluster that stays merged, at most
  17 for one that splits), though both branches behave as built; the pins' labels in airplane mode on
  a phone whose map never showed them online (it would mean clearing the owner's data); at most two
  `overview-pins-*.json` in `files/overview/` (no `run-as`). Blocked: panning and pinching with
  about 300 items writing no `overview loaded` and no `overview pins written`: seeding is now cheap,
  but this phone refuses injected multi-touch (`zoom` fails on `sendevent`) and the toolkit has no
  pan; at 35 trails and 23 activities they write nothing.
- **A tap on nothing** (overview-on-map review, [[2026-11-11-overview-on-map-design]] D139) was
  checked on the device on 2026-11-12, release build, over TEST data: a tap on the bare map closes
  the card (`outcome deselect`) with the framing unchanged, a tap on the selected route and one
  about 15 dp beside it keep it (`outcome none`, no line hit), and recording or paused a tap on the
  bare map keeps the followed trail. Unobserved: a double tap zooming without deselecting, the
  camera with follow on (it shifts with the card's padding, as D113 accepts), and a press whose
  query fails doing nothing (no failure was hit). Owed to the owner: the dimming level at 0.55 and
  whether the reach around the selected route feels right.
- **ERR-2 of the 2026-11-14 review** ([[2026-11-14-full-review]], `ac2c1e3`, the tolerant stream
  stop) was checked on the device on 2026-11-16, in the check-hooks check. Confirmed: no
  On Foot notification and no foreground service after each pause, discard and save, of agent
  sessions and of a recording through the screens; one `capture stream stopped` after each
  `recording paused`, and the discard's one stop logged 8 ms before `recording discarded`; none
  after `recording finished`, as a save always follows a pause and the pause had stopped the stream
  (`stopStreamTolerant` logs only a running stream); none in the capture across two cold launches
  with no recording. Unobservable without a forced failure: `stream stop failed`, and discard
  completing with the notification left up until the next launch. ERR-1's `fix batch not stored`
  needs a failing write and stays unobserved the same way.
- **T-104, the cards' title and summary rows** (DUP-3 of [[2026-11-14-full-review]], the shared
  `CardTitleRow` and `CardSummaryRow`), with T-76's last fragment (the trail card swapping its
  badge for the download progress, [[2026-11-06-hiking-ux-design]], D81), was checked on the
  device on 2026-11-16 in the phone's current scheme, in the check-hooks check. Confirmed: the
  trail card's name with `✓ Offline` and ⋮ beside it and the `Medium` badge under it; while a
  download ran, `⬇ 0%` between the name and ⋮ and `Downloading Outdoors · 0%` in the badge's
  place, and in a frame strip `⬇ 79%` to `86%` with its progress bar and `Downloading Satellite ·
  79%` there, then `✓ Offline` and the badge back; the activity card's name and ⋮, the `Moderate`
  badge with the date beside it, and its five tiles; the save-activity form's three tiles; the
  Activities list's ⋮ menu opening and deleting. On 2026-11-17, in both schemes, a trail name over
  three lines wrapped beside its ⋮ with the `Hard` badge under it, the pill keeping it on one line.
  On 2026-11-26, release build of `40cd38c`, in dark scheme: `⬇ 0%` to `93%` beside the name, the
  progress bar and `Downloading Outdoors · N%` in the badge's place, then `✓ Offline`. Unobserved:
  `⚠ Failed`. A network drop does not reach it: airplane mode on at 4 % left the card at
  "Downloading Default, Satellite · 4%" for 4.5 minutes, with nothing logged, and Mapbox resumed
  once the network was back (T-130). It needs a download that Mapbox itself fails.
- **The app-log capture** ([[2026-11-15-app-log-capture-design]]) was checked on the device on
  2026-11-15: a recorder started 1.5 min after a launch holds it; a kill and relaunch 2 min later
  shows both processes; an unplug and replug leaves one gap marker, no line twice, entries after
  it, and `logcat -T` takes its spaced time as one argument; a 15-minute walk with a recording,
  about 62 logcat lines a second, leaves the capture holding the launch 35 minutes back; `cleanup`
  leaves no recorder and no `adb logcat`, and keeps `NN-app-log.txt`. On 2026-11-17 a capture held
  82 minutes (15:26 to 16:48, three processes, about 2 000 lines) with no gap marker. Unobserved: a
  capture that cannot be written failing the next command with its cause.
- **A recording survives the death of its process**
  ([[2026-11-14-recording-survives-process-death-design]], T-95) was checked on the device on
  2026-11-15, release build of `ffcba43`, under a mock walk along a straight 4 km route, read in
  logcat and in Settings → Debug log. Confirmed: the three `TaskService` hunk markers in the APK's
  dex; after two `am crash`, a reinstall and an `am stop-app`, each with 60 s dead, a `runtime
  started` with no `cold start` until the reopen, a `Finished task` in logcat and a `fix batch` with
  `kept` 1 every 8 s while dead and for two minutes after, the reopen's `cold start` carrying the
  runtime's age (54 to 60 s), `launch action continue` and no toast, and after the first crash the
  pill at 295 m for 314 m walked (a plain recording falls 13 m short per segment); no notification
  while dead after the reinstall and the stop-app, back after reopening; four opens 0.3 to 0.4 s
  after the first finished delivery of a headless-born process with jobs finishing for a minute
  after, a fifth followed only 8 s before the phone dropped off adb, and three opens a minute after
  that delivery; a pause 0.7 s after a delivery (`TaskService invalidate-only` logged 2 s after that
  delivery), a resume, a save and a second recording in the same process that records; ten minutes
  dead with the screen off and dozing, one runtime and one `ncFunctionQueue` thread throughout,
  memory up 6 MB; two cuts (`launch action resume`, the toast "No position between 19:30 and 19:34",
  the new segment starting just after the last point) whose first batch held a fix taken before the
  relaunch and delivered after it, kept with `droppedBeforeSegment` 0; a plain recording with a
  pause, no toast and two segments. Seen in passing: a fix taken at the moment of a crash, delivered
  32 s late and after newer ones, is dropped by the fix gate as a jump (`seconds` -24); an open
  behind the lock screen evaluated the bundle at once but ran the relaunch (`cold start`, the cut)
  only at the unlock 11 minutes later, where it logged `stream start failed`, then `recovery
  re-issued the stream`. Not run: two quick crashes, and a migration under a live recording. Never
  logged: `TaskService clear-both`, as no host was destroyed while the app was open. Re-checked the
  same day on a release build of `28805da`: two more opens 0.31 and 0.39 s after the first finished
  delivery of a headless-born process, each with 9 jobs and 9 `Finished task` over the next minute;
  and twice, a swipe from recents and a reopen more than 30 s after the last fix, same pid, `launch
  action held` with no `detected an interruption` and no new segment. Owed, on the device:
  `TaskService clear-both` on the integrated build. It was logged only in the spike (build C). One
  attempt did not reach it, and the source suggests the UI cannot: a destroy needs no task
  registered and no activity bound within 2 s of a finished delivery, but back and home leave the
  activity bound, and a swipe after a pause kills the process.

  The T-84 re-check the spec asks for, a relaunch now able to open on a warm runtime: a warm
  relaunch opened on the camera of the process's first launch (2026-11-17), fixed by T-84 and
  checked 2026-11-24 (the last-camera entry above). Owed, the owner's: a real hike where the app dies, with real GPS;
  the mock walk does not show the field cadence.
  After it, in Settings → Debug log (areas capture and launch):
  - **while the app was dead:** `runtime started` with no `cold start` after it, then
    `fix batch` with `kept` above zero at regular spacing;
  - **a collapse would look like** minutes between batches while walking;
  - **batching:** `arrived` above 1 in the `fix batch` entries while the app is open; under the
    mock walk every batch held one fix, so whether the fused provider defers into batches is only
    shown by real GPS;
  - **at the reopen:** `cold start` with the runtime's age (`runtimeAgeMs`), `launch action
    continue`, then a `fix batch` about every 8 s;
  - **when a recording stays at "0 m" while the puck moves:** share the log before relaunching;
    `delivery fault` or `delivery waiting` names the JS path, their absence points at the native
    side.
- **T-49, preferences written only after hydration** (`69fa8a8`) was checked on the device on
  2026-11-16 ([[2026-11-16-check-hooks-rerun]]), on a release build `build-has --commit` proved: a
  preference changed in Settings survives a kill and relaunch (smoothing 100 m and speed mode, read
  in Settings and in `snapshot`'s stored preferences). That is a write after hydration surviving.
  Unobserved: the race the fix closes, a change made before the hydration lands (the first moments
  of a launch) or in a session whose hydration failed (it needs a failing AsyncStorage), leaving
  the other preferences as storage held them; `src/settings/__tests__/preferencesStore.test.ts`
  holds it.
- **device-check-reliability** (T-112, T-113, T-114, T-129, [[2026-11-26-device-check-reliability]]) was
  checked on the device on 2026-11-26, with this branch's toolkit and the installed build `40cd38c`
  (no app code changed). Confirmed: `native-errors` on a fresh launch exits 0 and prints the
  launch's `cold start` time (`11-26 17:27:32.954`, matching the capture), with no attribution
  line. `labels` taken while the `Trail deleted` toast is on screen answers with a tree (no
  `mSealed`), and the confirm tap settles in 1.1 s. `type 'a b'` on the map refuses with `nothing
  has focus` and no recording starts. After tapping a trail form's description field, `type`
  types into it, and the reader reports that field `focused="true"`. The owner replugged the USB
  cable with the reader running, and the next `labels` answered in 0.55 s. Owed: the reader's
  one restart on a stale server. Two `adb install -r` and one replug did not leave the reader stale,
  so `reader was answering its status but not reads` never showed. It shows when the stale state
  comes back by itself during a check. Also owed: a toast taken in the moment between a fresh reader
  start and its session's settings.
- **activity-sport** (T-131, [[2026-12-02-activity-sport]]) was checked on the device on 2026-12-02,
  release build of `2554eb8`, mocked GPS. Confirmed: after the migration every stored trail (17) and
  activity (21) reads hike, in the lists and on the card; ▶ opens the sheet on the selected trail's
  sport, else the last sport used; with nothing touched it starts 4 s later (`start started`
  `trigger: countdown`), a tapped chip stops it, back closes it with no session; the chips carry
  their icons and wrap; a force-stopped recording comes back with its sport; the title line
  ("Hiking along …"), the pencil's change (`sport changed`), and a trail switch leaving the sport;
  pace or speed per sport; a ride's ahead lines without times; fast-pace fixes all kept and a 350 m
  jump in 2 s dropped; the save form's sport, its default name following until typed over; a run
  saved by `record save` shows as a run; "Edit trail" changes the sport and the row's icon. After the
  owner's "Hike Hike with Sherlock", the card's sport moved to its summary row and was re-checked on
  the build of `f974efc`: the name once, then "Easy" and "Hike" (a trail: "Medium" and "Hike"). The
  owner confirmed on 2026-12-07 what the toolkit could not reach (T-146): the import form's Sport
  row opening on the last sport used, and the form's own save of a changed sport. Owed: the
  owner's feel of the countdown, a real ride above 36 km/h, a believable moving time on a real run.

- **feature-list, the feature list and the field registry** (T-132, spec `feature-list`) was checked
  on the device on 2026-12-08, release builds of `9951f74`, then `3395ca9`, `e76a645` and `8ff43fb`,
  on the owner's data. Confirmed: the update kept every activity (same count, migration 0011
  applied, the stored efforts and a track intact); Settings → Features lists the seven features, a
  switch on Effort and Description only; Effort off hides the save form's selector and every effort
  badge without a restart, on brings them back; Description off hides a stored text, on brings it
  back; a switch off survives a force-stop; the debug log holds `settings` `feature switched`
  `{feature, on}`; `record save` with no `--effort` stores a null effort and no badge shows; a
  trail's card shows a linked activity's description under its name on two lines, a tap on it
  showing the activity; the save form has a save icon ("Save") right of its title and ends with the
  "Save activity" button, and the owner saved with the icon; the switch's thumb slides both ways,
  in ~50 ms frames, once react-native-screens is patched (`e76a645`); its colours match the dark
  theme to the pixel; after that patch, the map's framing and controls and a scrolled Trails list
  are unchanged by a push and a pop, with no native error. Unobserved: Settings scrolling, since its
  rows fit this phone's screen at its font scale; the switch's colours in the light
  scheme, since the phone's scheme follows its night schedule and the toolkit cannot set it (both
  runs were after dark). Owed, the owner's: whether the Features page reads well and is easy to
  find, whether the switches look right and slide, and whether the save form feels right with the
  save icon at the top and Save at the bottom.

- **companions, who was there picked from chips** (T-158, spec `companions`) was checked on the
  device on 2026-12-09, release builds of `ee1785c`, then `409df65` after two fixes, on the owner's
  data. Confirmed: the update kept every activity (same count, migration 0012 applied, the two
  tables empty); `record save --with` stores `DEVCHECK` companions and `cleanup` deletes them; the
  card's "Who was there" and the row's "with DEVCHECK Ana, DEVCHECK Ben", hidden by People off and
  back with it on, without a restart; the People row dumps as "Open People" and the "People" switch
  and opens the page with People off too; Hermes folds and normalises ("ÉLODIE" saved after
  "Élodie" gives one companion) and sorts "DEVCHECK Élodie" before "DEVCHECK Zed"; the save form's
  chips wrap, a tap selects, "+" shows its suggestions above the keyboard, Enter adds a new name
  selected and selects a known one typed in another case, leaving the box drops its text, and a
  discarded form stores no new name; the rename sheet's box sits above the keyboard and one tap on
  Rename renames or asks to merge; merge and delete ask with the quoted names and the count, keep the
  activities, and log ids and counts only. Unobserved: an activity saved through the form showing a
  name added with "+", since the toolkit cannot give the form a `DEVCHECK` name (T-168); a typed
  accented name in the form, since `type` is ASCII only (the fold itself was seen through the
  hook).
  The owner tested the build on 2026-12-10 and confirmed the chips' order and adding a name with "+"
  with the phone's keyboard.

- **feature-folders, each feature in its own folder** (T-177, spec `feature-folders`) was checked on
  the device on 2026-12-11: the "before" on the installed release build of `24841fe`, then the
  release build of `0141c1d`, on the owner's data. Confirmed: the update kept every activity and
  companion (same counts, no migration added) and the stored feature switches (Description off
  before and after); a `DEVCHECK` activity saved before the update shows the same "Hard" badge,
  byte-identical in a crop, and the same "Who was there" on its card and row; an owner's activity
  with a description shows it as before with Description on; with Description off the save form
  asks Effort, then Who was there, and no description; Settings → Features lists the eight
  features, and "Open People" opens the page through the generic route, titled "People" in every
  frame that shows it, with People off too; on the People page a rename, a merge (asked as "Merge
  companion", no count, as the code has it) and a delete (asked with the count, the activities
  kept) apply and log ids and counts only. Unobserved: the "This page does not exist" screen for an
  unknown code, which no screen links to (its resolver is unit-tested). Nothing owed.
- **rating-and-weather, a rating and the weather on an activity** (T-157, spec `rating-and-weather`) was
  checked on the device on 2026-12-13: the "before" on the installed release build of `f1ee297` (T-122),
  then the release build of `e40c831`, on the owner's data. Confirmed: the update kept every activity,
  trail and companion (same counts, the owner's rows unchanged, migrations 0013 and 0014 applied, no
  stored rating or weather); a `DEVCHECK` activity and trail saved before the update show the same badges,
  pixel-identical in crops, and no "★"; Settings → Features lists Rating (on) and Weather (off) after
  Effort; the save form asks effort, the five stars ("1 star" to "5 stars"), then description and who
  was there; a tap on "4 stars" lights 1 to 4 in the `rating` colour, selected, and a second tap clears
  them, a tap on "2 stars" after it lights 1 and 2; with Weather on the form offers Sunny, Cloudy, Rain,
  Snow and Wind with their icons between the stars and the description; with Rating off the form has no
  stars and no row a "★"; a list row's first line dumps its badges' spoken text as its content-desc; no
  native error. Then on 2026-12-14, release build of `c997014`, with T-146's `clear` to give the save
  form a `DEVCHECK` name: an outing saved from the form rated 4 with Rain shows "4 ★" (spoken "rated 4
  out of 5") and "Rain" before the sport on its card and its Activities row; after outings rated 4 and
  5 along one trail, its card, its Trails row and the recording card's trail row show "4.5 ★" (spoken
  "rated 4.5 out of 5 on average"); Rating off hides every "★" and on brings them back, Weather off
  hides "Rain" and on brings it back. Owed, the owner's: the stars' size, spacing and tap feel, the
  weather icons and colours and the `rating` colour in the light theme (both runs were in the dark
  theme).
- **elevation-door, the elevation computation behind one entry** (T-182, spec `elevation-door`) was
  checked on the device on 2026-12-13: the "before" on the installed release build of `e40c831`, then
  the release build of `65f97a4`, on `DEVCHECK` data. Confirmed: the climb trail's card collapsed and
  open, a saved activity's card, a held drag on the graph (tooltip "173 m · 568 m · +10%", the cursor
  line, the marker on the route), the same screen once the finger lifts, and a trail with no profile
  resting on its pip row with a plain route, each pixel-identical below the status bar on the two
  builds; Settings → Features lists Elevation with no page to open, and People opens its page;
  recording along the climb, the graph with its puck and the ahead lines with their times ("Next climb
  in 1 min (140 m) · 40 m to climb", then "Climbing · 1 min to the top (20 m up)"); an effort given
  through the check hook shown on the saved card; a companion renamed on the People page, then deleted
  by `cleanup` and gone from it; no `error` line in the log. Unobserved: a trail with no elevation
  point at all, since the staged one kept its first (T-184). The feel (the marker
  following the finger on the graph with no lag, a vertical drag started on the graph still moving the
  card) was the owner's, reported done on 2026-12-14.

- **personal-curve, the moving time learned per slope and per sport** (T-144, spec `personal-curve`)
  was checked on the device on 2026-12-13, release build of `edbee45`, on the owner's data (20 hikes
  and no ride of 2 km or more). Confirmed along `DEVCHECK curve` (1 km flat, 600 m at 8 %, 1.4 km
  flat): a recording started with the card collapsed reads no curve until the card opens, which writes
  one `personal curve read` line (hike: 20 qualified, 10 counted, 898 ms); closing and opening it again
  writes none; a hike's times carry `~` while that read runs, then none; a ride with no ride saved shows
  distances only; after one faked ride of 2.4 km at 29 km/h the next shows "Trail end in ~6 min (3.0
  km)"; once it is deleted, distances only again, in the same process. On this
  branch alone the hike's card kept an empty strip under its lines after its first opening, a `~` line
  having wrapped. Re-checked on 2026-12-14 on a throwaway merge with `master`, which holds T-122: the
  card comes down once the `~` goes and stands at the same height when opened again, and a ride's climb
  line that gains its time and wraps ("Next climb in ~12 min (14.0 km) · 47 m to climb") stands whole
  above the nav row. Owed, the owner's: opening the card feels as quick as before; on a real hike with a
  climb then a descent, the time left at the summit is close to the time the descent takes; a real
  ride's times look believable.

- **card-sections, a detail card built from sections, one of them its head** (T-160, spec
  `card-sections`) was checked on the device on 2026-12-16: the "before" on the installed release build
  of `532e270`, then the release build of `ddb2683`, in dark scheme, mocked GPS. Confirmed: with every
  feature on, the trail, recording and activity cards hold the same content in the same order, collapsed
  and open, the open ones within about 1 dp; Ahead off takes the ahead lines off the recording card and
  on puts them back in place; with Elevation off no card shows the graph and the route keeps its slope
  colours; the collapsed card then shows one whole row of tiles on a trail and on an activity, and the
  trail's end line on a recording along a trail, the map's buttons just above it; held part-way open, the
  rest of the head shows in place, cut at the nav row's top edge, and the title comes under it;
  "Not on the trail" never shows on the way to Settings and back; with Elevation and Ahead off a
  recording's card rests on its pip row and opens; a trail with no elevation rests on its first tiles;
  a recording with no trail shows "No elevation yet" from its first second, the card as high once the
  line comes; no `error` line and no `section failed to render`. Seen: early in a pull the head's resting
  line or row, the graph's too, lies over the nav row still fading in. Unobserved: a large font scale,
  and Android 14 or later, where the fixed height of a text head may be a few dp more than its line.
  Owed, the owner's: how opening and closing a card whose head grows feels; the scrub and the vertical
  drag on the graph; the look of the cropped Stats, the single ahead line and the empty graph, in light
  and dark themes.

- **activity-tags, an activity carries tags picked from chips** (T-159, spec `activity-tags`) was checked
  on the device on 2026-12-19: the "before" on the installed build of `4d2a47d`, then the release build of
  `4897c60`, on the owner's data. Confirmed: the update kept 25 activities, 2 companions and their 6 links,
  applied migration 0015 and left `tags` and `activity_tags` empty with their three indexes; Tags is off
  after the update and the save form then asks no tags; companions as before ("Who was there" on the card,
  "with DEVCHECK Ana" on the row); with Tags on, `record save --tag` stores `DEVCHECK` tags, the card lists
  them under "Tags" after "Who was there" and before the linked trail, and the row still names people only;
  the save form asks Tags last, offers the last activity's tags, and "Add a companion" then "Add a tag"
  leaves only the "New tag" box open; a tag typed and entered is selected among the tags only, and a
  discarded form stores none; the Tags page's rename ("Rename tag", "Tag renamed"), the merge it asks for
  ("Merge tag" quoting both names) and the delete ("Delete tag", the count, "The activities are kept"),
  the card following each and the activity kept, then "No tags yet. Add tags when you save an activity.";
  Tags off hides the card's block and the page still opens, on again shows it without a restart; `cleanup`
  deletes the `DEVCHECK` tags last and leaves no `DEVCHECK` row or orphan link; the log holds `tag renamed`,
  `tags merged` and `tag deleted` with ids and counts only, and no `error` line. Seen: cleanup deleting the
  activity shown on the map logs `warn error activity not found` (T-119); a `tap` reached the owner's
  dictation bubble drawn over the form (T-198). Unobserved: the two boxes' order with the keyboard up
  between the taps (it was closed between them). Owed, the owner's: whether the save form reads well with People and
  Tags both on, and adding a tag with "+" with the phone's keyboard.

- **phone-reservation, one agent at a time on the phone, on a copy of the owner's data** (T-187, spec
  `phone-reservation`) was checked on the device on 2026-12-19, release build of `445860a6`, with the owner away.
  Confirmed: `reserve` puts the app on the copy in 2.7 s, the tag over the map, the lists, a form and a sheet, the
  other labels where they were; what is changed on the copy never reaches the owner's data (74 sums the same before
  and after); a crash with a recording live comes back on the copy; `build` over a copy stays on it; a touch on the
  tag ends a build in 10 s and a walk in 1.4 s, and leaves the phone on real GPS; ten silent minutes hand a clean
  phone to the next in the queue; a waiter of an hour is woken and its code works; `recover` lists an activity saved
  on a copy thrown away; the owner's offline map outlives its trail's deletion on the copy, and the copy's own maps
  are gone; three changes of side each way show no crash and no locked database. The "A name is needed." hint under
  a disabled Save shows too (T-132). Unobserved: a waiter from another session (one agent played both sides; the
  tests run two real processes); a pinch, which the phone refuses (T-118); the cause printed when a copy fails
  (T-203); the owner's offline map drawn without network after a return. Owed, the owner's: the app opened unplugged
  is on their own data, and so after a faked walk, on real GPS; whether the tag is easy to notice and hides nothing
  needed (it covers the top of the header titles); whether the tap on it feels like one gesture.
- **lacet-identity, the app becomes Lacet** (T-137, spec `lacet-identity`) was checked on the device on
  2026-12-19, its launch times and redrawn animation on `8adbda4c`: the update keeping the data, the name,
  the links, the green controls in light mode, the icon, the launch animation, the stroll, the still lace
  with a recording live or animations off, the splash in both modes, the loading lace. The map is fully
  shown 0.11 and 0.16 s later than before (medians of five; the new build timed in dark mode, the old in
  light), under the 0.2 s the owner accepts. The owner judged the feel and the greens the same day. Owed:
  the lace in the status bar, on a phone that shows the icons of silent notifications; that the fade does
  not wait for the release when a recording's process died, since the app was ready at about the release.
- **company-pace, the moving time at the pace of the slowest of the company** (T-174, spec `company-pace`) was
  checked on the device on 2026-12-20, release build of `e441f861`, on faked rides of 2.4 km (three alone, one
  with a companion A slower on the climb, one with A and a companion B). Confirmed: the start sheet's chips under
  the sports, none selected, and none with People off; a chip tap stops the countdown, and "Start now" starts with
  the company (`start started` `companions: 1`); the "+" box and its suggestions above the keyboard, a typed name
  becoming a selected chip, and the sheet back down once the keyboard closes, as the People page's rename sheet; on
  the pencil's sheet a chip tap leaves it open and a sport tap closes it; the company kept through a crash of the
  process, selected on the save form, and one companion unpicked there left out of the activity; at the trail's
  start "Trail end in 9 min (2.4 km)" with A, "5 min" with nobody, with no new fix between the two, and "~9 min"
  with B, only seen in a group; the two curves read in 167 ms, B's in 35 ms; no `error` line, and no name in a
  `recording` line. Seen: the app crashed as the form's save showed the activity, the activity whole (T-190); the
  open card drawn once at its collapsed height after a change of company (T-212). Owed, the owner's: the start
  sheet with its chips is as quick to pass as before; on a real outing with a slower companion picked at the start,
  the time left at the start is close to the time the outing takes.
- **card-editing, a card's sections arranged on the card itself** (T-161, spec `card-editing`) was checked on the
  device on 2026-12-20, release builds of `b8cb96fc`, then `fbb8f152` (Reanimated 4.5.5). Confirmed on both: the
  three cards as before with nothing arranged, the Edit line aside; the editor, its Hidden group, the head above it;
  starring, and the collapsed card at its new height with the map's buttons just above; back, then back again, and the
  pull-down; the reset; a drag by the handle, its order kept after a restart and for that sport alone; a drag near the
  edge scrolling the list; the card still during a drag and a quick flick; the app left in mid-drag storing nothing;
  the long-press on the graph and on the ahead lines, beside the scrub, the pull and the pip row's tap; a recording
  going on through it all. The card that disappeared after Edit, 7 times in 7 on Reanimated 4.5.1, did not in 24
  tries, then 7, on 4.5.5. Owed, the owner's: the feel of the drag; whether Edit is found without being told; the
  length of the long-press, and whether resting a finger on the graph to read it opens the settings too soon; the look
  of the editor in light and dark themes. Never tried: what TalkBack says of "Move up" and "Move down".
  On 2026-12-21, release builds of `dc05764c`, then `df4db19c`, the first to hold it with `company-pace` and T-196:
  the recording card of a ride with a companion arranged during the ride, starred, hidden and reset; both ahead lines
  on the collapsed card when they are its head, one line and the room of two off the trail; the card standing
  through 24 changes of company (T-212); a companion renamed from the save form's chip; no `error` line.
