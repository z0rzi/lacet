---
name: device-check
description: Drive the owner's plugged-in Android phone over adb to check Lacet's runtime behaviour (screens, map, puck and camera, recording, persisted data), including faking a walk with mock GPS. Use for any device check or device verification, or when a behaviour needs the real app on the real phone, or when the owner wants back a hike lost on a check copy (`devcheck recover`). Dispatching one to another agent: brief it with a check plan (`.claude/skills/device-check/BRIEF.md`).
---

# Device check

You drive the owner's phone over adb, observe the app, and report evidence. The phone is a
OnePlus DN2103, Android 13, 1080x2400, the only device plugged in. The app is the release
build of `com.zorzi.onfootrn` that `devcheck build` makes, with check hooks.

Everything goes through the toolkit, `.claude/skills/device-check/devcheck` (below: `devcheck`),
run from the repo root. Its source and tests are in `tools/device-check/`.

## The phone is yours from `reserve` to `release`, on a copy of the owner's data

Several agents share the phone. A **reservation** makes it yours alone: `devcheck reserve` prints a
short code, and every command takes it before its words, `devcheck --as k7m tap 'Save'` (`do` and
`video` once for their list). The examples below leave it out. Only `reserve`, `queue`, `route` and
`recover` take none, so routes can be written while you wait. A code in your brief is a reservation
already taken for you.

While you hold it, the app works on a **check copy**: the owner's trails, activities, companions,
tags and settings, copied whole. Change anything there; `release` throws the copy away and the app goes back to
the owner's data, which you never touched. A small tag at the top of every screen says so, "Check copy"
with the button "Back to my data": it is in every shot and every labels line, and is no finding.

You lose the phone after ten minutes with no command running, and when your session is closed. A walk, a
build or a `wait-for` counts as running; an idle wait on the host does not, so spend a longer one (an app
timer, a stretch dead or in the background) inside `devcheck adb shell sleep <seconds>`, left in the
background. `release` before you ask the owner something. If the ten minutes did run out, send your next
command all the same: the code and the copy go on as they were while nobody else has reserved.

The owner can take the phone back at any moment, by that button or by unplugging the phone and opening
the app. It is then theirs for ten minutes, longer while they record. Your check is interrupted, not
failed. The phone takes a touch, a key or a fake position of yours only while the app is on the copy: one
that comes after is refused, and a gesture under way goes no further and lifts the finger. Raw input
through `devcheck adb` is not held back so.

| The command says | Do |
|---|---|
| `You need to reserve the phone …`, `the code … holds no reservation` | `devcheck reserve` |
| on `reserve`: `the phone is reserved by …`, `… wait for it`, `the owner is recording …`, `the owner took the phone back at …` | `devcheck queue`, left running in the background: its end wakes you, with your code printed. Stopped, it loses your place |
| `the owner took the phone back, and your reservation ended with it`, `your reservation expired …` | queue (or reserve) again, then start the check over from the Preflight: what you staged went with the old copy, and another agent's build may be on the phone |
| on `build`: `refused: the owner is recording …`, `the build is stopped: the owner is recording …` | `devcheck release`, then `devcheck queue`, and build at your turn |
| on `reserve` or `build`: `cannot read whether the owner is recording …` | once more; refused still, the check is `blocked`: tell the owner |
| `refused: the installed build does not say it is on a check copy` | `devcheck state`, then the command again; refused still: `devcheck build` |
| `refused: the app is on the owner's data …` | `devcheck release`, then `devcheck reserve` |

## Hooks set the stage, the screen plays the claim

A **check hook** is a command the toolkit sends the app with `am broadcast`; the app runs it
through the code its screens call, rules included, and answers in the broadcast's result. Hooks
never read or touch the screen. They are the **stage**: everything a check needs around the
behaviour it is about.

- **Set up**: `import-gpx` a trail, `record start|pause|resume|save|discard` a recording,
  `select` or `clear-selection` what the map shows, `delete` an item, `prepare-launch` the splash and
  the slowness of the next launch.
- **Read**: `state` for where the app stands (the screen in front, the data it is on, the selection,
  the map and follow modes, the recording, the build), `list` for the ids of the trails or the
  activities, `snapshot` for what the app persisted.

The screen (`tap`, `labels`, `shot`, `frames`) is for the **claim**: what the app draws, says and
does under a tap. A claim about a screen a hook stands in for (the GPX picker and trail form, the
record button and paused controls, the save form, a delete dialog) drives that screen with `tap`;
the hooks still set the rest of its stage.

A hook's command prints the hook's result, or fails with one of:

- `<hook> refused: <reason>`: the app's own rule refused it and did nothing. The reason is
  evidence; the rules are in the command table. Off a check copy, the app refuses every hook that
  changes anything, `recover`'s aside, whatever the toolkit asks.
- `Lacet was not ready within 30 s: still loading …`: the toolkit waited through the app's
  `not-ready` (stores, offline packs, recording state) and the bound ran out.
- `no check-hook dispatcher answered`: the installed build has no hooks; build (Preflight). It
  comes within 10 s of Lacet in front, not at the 30 s bound.
- `Lacet gave no reply within its deadline`: the hook may have run; read `state` before sending
  it again.

Each hook writes one `hooks` line to the debug log, `hook <name> ok|refused|not-ready|busy|failed`,
so the capture shows what you did among what the app did.

## What you may verify

You may mark a behaviour **device-verified (agent)** when your evidence shows it directly:
what renders and where, the puck position and the camera following it, UI state and text, the
debug log, what a recording contains, and what survives a kill and relaunch. **Feel** stays the
owner's step: gesture response, animation smoothness, perceived latency, and real outdoor GPS.
Report those as `owner to verify` and never claim them.

## Steps

1. **List the checks**, before you take the phone. The claims you were given are the scope. A brief
   carrying a check plan ([BRIEF.md](BRIEF.md)) is the list: run it, read the files it names when a
   step does not go as it says, and report where you departed from it. Without one, each claim gets a
   one-line expected observation, the hooks that set its stage and, if it moves, its pace (see Walks).
   Write the routes they need (`devcheck route`). Done when every claim has them.
2. **Reserve.** With a code in your brief, go on to the Preflight. Otherwise `devcheck reserve`, or
   `devcheck queue` when it is refused (the table above). It cleans what the last agent left, makes the
   copy and restarts the app on it. `the app stays on the owner's data: the installed build cannot make
   a check copy` gives you the phone all the same: the Preflight's build makes the copy. Done when you
   have a code.
3. **Preflight.** Name the build on the phone, and build only when it lacks the change.
   - `devcheck state`. It launches Lacet when no hook answers and waits until it has loaded;
     its `data:` line says `check copy`, and its `build:` line is the installed build's identity
     (commit, uncommitted changes, native fingerprint). `no check-hook dispatcher answered` or
     `build: no identity`: build.
   - `devcheck build-has --commit <rev>`, `<rev>` the commit the change landed in (`HEAD` for this
     checkout, uncommitted changes included). It reads the identity from `state`, or, on a build
     without hooks, the one the build logged at its last launch, and says `holds`, `does not hold`
     (build) or `cannot tell`. `cannot tell` because the capture holds no launch, or one older than
     the install: relaunch Lacet (Rules) and run it again; for any other reason: build. A build
     made with uncommitted changes holds them only while the working tree stands on the same
     commit with the same changes.
   - **Build** in the background with
     `nix-shell ../shell.nix --run '.claude/skills/device-check/devcheck --as <code> build'`
     from the repo root: it prints the identity, builds the release with check hooks for the
     phone's architecture, installs it and opens the app on a check copy (about 3 minutes in a fresh
     worktree, a minute or two in one that has built before). Only this command makes a build that
     carries an identity and answers hooks. Then `build-has --commit` again, and say in the report that
     a build was needed.
   - `devcheck native-errors`: any line it prints is evidence before the first check (quote it
     under **Other observations**, or as the cause of a check it explains).

   Done when `state` says `data: check copy`, `build-has --commit` says `holds` and you have the native
   errors.
4. **Run them.** Set each check's stage through hooks (Test data): the owner's own trails and
   activities are on the copy, and what needs a known shape you create. Read where the app stands with
   `state`. Then observe the claim on the screen and in the log.
   Wait on events (a label named with `tap --until` or `wait-for`, a walk's own return), and run
   anything longer than a minute in the background so the harness tells you when it ends. While a
   long wait runs (a walk, a time the claim sets, an app timer), run the checks it does not
   disturb. A variant you think worth running (another theme or layer, a second kill) goes in the
   report under **Other observations** as a suggestion, unrun. Done when every listed check has a
   verdict.
5. **Release**, once every check is done, or as soon as you stop early, unless your brief says the
   dispatcher keeps the phone. Take from your snapshots what the report quotes, since it deletes them,
   then `devcheck release`. Nothing needs deleting first: your trails, activities and settings go with
   the copy, as does a recording of yours still live, and the fake position ends with them. The capture
   stays in the evidence folder as `NN-app-log.txt`. Done when it prints `the phone is free`. `the phone is free, but not clean: …`
   names the steps that failed, and the next `reserve` cleans again: quote it in the report.
6. **Report.** Per check: verdict `verified` | `failed` (what contradicted it) | `owner to verify`
   (feel) | `unobservable` (why) | `blocked` (what stopped you), then the evidence: what you did,
   what you saw (on-screen text, hook replies and log entries quoted verbatim, the owner's names and
   positions left out), file paths. Then **Other observations**: anything odd seen in passing, with
   evidence, and the variants you suggest. Then the state you left the phone in: the build on it, and
   whether `release` left it clean.

## Rules

- **Every adb call goes through the toolkit.** What no command does goes through
  `devcheck adb <argument>...`, which checks your code, hands the arguments to the SDK's adb as given,
  prints its output and exits with its code. Never call `adb` directly, the SDK's included: the
  call reaches the phone while another agent holds it, and the system `adb` is another version, which
  restarts the server under the phone.
- **`phone gone` means `blocked`.** A toolkit command that loses the phone tries one reconnect,
  waits up to 4 minutes, then exits 3 with `phone gone` and, for a walk, the mark it reached. One
  exception: when the phone drops while `devcheck adb` runs, you get adb's own error and exit code.
  Mark the checks left `blocked`, say early in your reply that the phone dropped off so the owner
  can replug it, and report that the phone may still stand on the fake position, until they open the app
  unplugged or you `release`. Once it is back your code still works if nobody reserved since.
- **The owner's other apps stay out.** Every command that looks or touches (`labels`, `shot`,
  `frames`, `video`, `tap`, `zoom`, `scroll`, `drag`, `flick`, `wait-for`, `back`, `type`, `clear`, `enter`) refuses when
  another app is in front (a system picker or share sheet your check opened is fine), and `frames` deletes a
  burst that ends on another app. Screenshots, gestures, keys and text go through those commands, so
  each one is checked; raw `input` is only for the app switcher, waking the screen (Looking and
  driving) and a claim about the tag's button (below).
- **"Back to my data" is the owner's button.** A touch on it ends your reservation. `tap` refuses it,
  and refuses a target whose middle lies under it: scroll the target clear. `drag`, `flick` and raw
  input do not look, so keep their points off the tag. A claim about the button itself touches it with
  `devcheck adb shell input tap <x> <y>`, the point read from a `shot`'s dump.
- **The copy is free to change; what lies outside it is not.** The owner has approved creating,
  editing and deleting anything on the copy, their own trails, activities, companions and tags included; no
  brief needs to grant it again. Outside it are:
  - the offline maps. The app keeps the owner's from you: deleting a trail on the copy leaves its
    map on the phone, and downloading or resuming one shows as a failed download (`download failed`,
    `stage` `start`, in the log), which is the copy's rule and no finding. Check downloads on a trail you made; the maps you download go at `release`.
  - the phone's shared storage, where `stage-gpx` alone writes, and the phone's own settings.
- **A live recording you did not start may be the owner's hike**, begun on the copy by mistake: send
  it no `record` command, do not `release`, which would end it, and stop there: say so at once in your
  reply. What was recorded by the time another agent reserves is kept, for `recover`.
- **The owner's names and positions stay out of reports, Tickets and commits**: the repo is public, and
  the copy holds their real data. Quote fake positions (walk coordinates) or none, and strip real ones
  from logcat or `dumpsys location`. Name an item of theirs by its id, which is all `list` gives. A
  labels line of a list, the map or a save form carries names: quote from it the labels a verdict rests
  on. A companion is a real person's name; a tag is something the owner wrote. `recover` prints the names of their activities: they go in
  your reply to the owner, nowhere else.
- **A snapshot holds the owner's routes and names, their companions and tags among them.** Quote from it
  only the rows you made, counts, and of the owner's rows the columns that are not positions or names
  (no latitude, longitude, point or geometry; no `name` or `name_key`). Never copy its files out of the
  evidence folder; `release` deletes them. To compare the data across a `release`, keep a checksum per
  table (`sqlite3 <file> '.dump trails' | sha256sum`).
- Leave the package and the phone intact: no `pm clear`, uninstall, permission changes, or other
  apps' data. The three Appium packages (`io.appium.settings`, `io.appium.uiautomator2.server`,
  `io.appium.uiautomator2.server.test`) are the toolkit's own: they may be started and
  force-stopped, never the owner's apps. Relaunch with
  `devcheck adb shell monkey -p com.zorzi.onfootrn -c android.intent.category.LAUNCHER 1`
  rather than `am force-stop`, which leaves the package `stopped=true` and blocks background
  wake-ups. To kill as the owner does: `devcheck adb shell input keyevent KEYCODE_APP_SWITCH`, then
  swipe the card up (`devcheck adb shell input swipe 540 1200 540 200`). That swipe ends the process
  only when no recording runs: a live recording's foreground service keeps it alive, and the relaunch
  logs `launch action held`. For a **process death** with a recording live,
  `devcheck adb shell am crash com.zorzi.onfootrn` (approved by the owner, 2026-12-08): Android restarts
  the service within seconds, and the relaunch with `monkey` starts a fresh JS runtime in it. Confirm
  the death in `devcheck adb shell dumpsys activity exit-info com.zorzi.onfootrn`
  (`APP CRASH(EXCEPTION)`). After either, the app comes back on the copy.

## The toolkit

`devcheck` with no arguments prints this list with each command's options. The commands that drive the app,
write to it or move the position need it on the check copy; the reads, `build`, `adb` and `walk stop` need
only the reservation.

| Command | Does |
|---|---|
| `reserve` | takes the phone and prints your code: cleans what the last holder left, puts the app on a new check copy and waits for it there. Refused while another agent has the phone or waits for it, while the owner records, and for ten minutes after they took the phone back. A copy that cannot be made frees the phone and prints the cause |
| `queue` | waits for your turn, first come, first served, in the background. Prints your place and who has the phone, each time that changes; at your turn reserves as `reserve` does, prints the time and the code on one line, and ends. Keeps your place while the phone is unplugged, or in the owner's hands |
| `recover [<n>]` | for a hike the owner recorded on a check copy by mistake, when they ask for it. Lists the activities left on the copies thrown away in the last seven days that the owner's data does not hold, each with its number, name, distance and the copy's day, the copies it cannot read with the reason, and those holding a recording that was never saved, which it cannot add; with a number, adds that one to the owner's data, once however often it is asked. Your checks' activities are in the list too: add the one the owner picks. Refused while the phone is reserved, while the owner records, and on a check copy (one left behind goes with `reserve`, then `release`) |
| `walk to <mark\|end> --pace walk\|fast\|<m/s> [--route FILE] [--offset M] [--accuracy M]` | moves along the route a fix a second, returns at the mark, standing |
| `walk jump <mark\|end> [--route FILE] [--offset M] [--accuracy M]` | puts the position at a mark; refused while recording |
| `walk status` / `walk stop [--force]` | where the fake position is / stop the mock, on either side of the data; refused while a walk of yours moves, which `--force` cuts short |
| `route <name> <stretch>... [--from LAT,LNG] [--bearing DEG] [--ele M]` | writes a GPX titled `<name>` into the evidence folder, as `route-<name>.gpx`; needs no phone |
| `import-gpx <file> [--difficulty Easy\|Medium\|Hard] [--sport walk\|hike\|run\|trail-run\|ride]` | hook: pushes the GPX into the hook folder and imports it, named by its title, for the sport given (hike by default); prints the new trail's id; refused unless the map is in front |
| `stage-gpx <file>` | pushes a GPX into the phone's shared Download folder as `/sdcard/Download/DEVCHECK-route-<title>.gpx` (the title made safe), where the system picker lists it at once under Downloads, for an import through Trails → **Add a GPX file** (Test data); the trail takes the GPX's own title, and an untitled GPX names it after the file; `release` finds it by that prefix and deletes it |
| `record start [--sport walk\|hike\|run\|trail-run\|ride] [--with <name>]...` / `record pause` / `record resume` / `record discard` | hooks: start a recording, an **agent session** in `state`, and drive the live one, started through the screen too; print its id. `start` records the sport given (hike by default) with the companion each `--with` names (none without), and leaves the last sport used as it is: only the app's screens store it (**Start now**, a change of sport, the save form). All refuse unless the map is in front; `start` and `resume` refuse, never prompting, when a permission is missing, location is off or the app is behind (`start`: or a recording is live) |
| `record save <name> [--effort Easy\|Moderate\|Hard\|Max] [--sport walk\|hike\|run\|trail-run\|ride] [--with <name>]... [--tag <name>]...` | hook: saves the paused recording as `<name>` (no effort unless `--effort` gives one), with the recording's sport unless `--sport` replaces it, with the recording's company (none with People off) unless `--with` names another (the companion each names), with the tag each `--tag` names (none without), linked to the trail shown, and shows it on the map; prints the new activity's id; leaves the last sport used as it is, as `start` does; refused like the other `record` commands, and unless paused |
| `delete trail\|activity <id>` | hook: deletes one item by its id, a trail with its offline map unless that is the owner's, its activities kept; refused unless the map is in front |
| `release` | cleans the phone and gives it back: stops the mock position and a moving walk; throws the check copy away, a live recording saved on it first, and waits for the app on the owner's data; stops the reader and the recorder and keeps the capture; empties the hook folder; deletes every staged GPX from the Download folder, naming any it could not, and every snapshot from the evidence. A step that fails is named, and the phone is freed all the same (exit 1). Refused while another command runs under the same code (a build), a walk aside |
| `state` | hook: one reading a line: the screen in front (its route, `/` for the map), the data the app is on (`check copy` or `the owner's`), the selection, the map and follow modes, the recording phase and whether it is an agent session, the build's identity; launches Lacet and waits until it has loaded when no hook answers |
| `list trails\|activities` | hook: how many trails (or activities) the app holds and the id of each, the owner's and yours, with no name; answered on any screen and while recording |
| `select trail\|activity <id>` / `clear-selection` | hook: shows the trail or activity on the map as its list row does / shows nothing; refused while recording or paused, and on an id the list does not hold |
| `prepare-launch normal\|still [--hold MS]` | hook: the splash of the next launch, the launch animation (`normal`) or the still lace (`still`), and how long the app's readiness is held back once it is ready (0 by default, 10000 at most), the splash staying up meanwhile; prints both; answered on any screen. The next launch uses it up (Looking and driving, with the exceptions) |
| `snapshot` | hook: the app's database (a consistent copy) and its stored preferences (JSON, the last camera left out) into the evidence folder as `NN-snapshot.db` and `NN-snapshot.preferences.json`, deleted on the phone; prints both paths; query the database with `sqlite3` |
| `labels` | the labels on screen in one line and the time the read took; no file, no screenshot |
| `shot <name>` | screenshot, half-width copy, dump and the same labels line |
| `frames <name> --count N --every MS` | N screenshots (2 to 10) MS apart, as one half-width strip, with each frame's time |
| `crop <shot> <label>` | cuts a shot to one control |
| `tap <label> [--hold MS] [--until <label> \| --until-gone <label>] [--timeout S]` | taps (or long-presses) by accessibility label or text once it stands still, then waits for the label to appear or go (default 10 s) or, with none named, for the screen to settle; prints what it caused and the labels on screen; refuses the owner's button (Rules) |
| `scroll up\|down` | drags the largest list on screen by a third of its height, inside it and above an open keyboard (`down` brings the rows below), then waits for it to settle; prints what it caused and the labels on screen |
| `drag <name> <X,Y> <X,Y> --hold MS` | one finger down at the first point, along a straight line to the second, held there MS (10000 at most), then a `shot` under it, whose files and labels line it prints; then it lifts, also when the shot fails; refuses, sending no gesture, a point off the screen |
| `flick <X,Y> <X,Y> [--ms MS]` | one quick swipe from the first point to the second in MS ms (80 by default, 10 to 500), lifted at speed, so the app reads a fling; refuses, sending no gesture, a point off the screen |
| `back` | presses the back key, then waits for the screen to settle as a tap does; prints what it caused and the labels on screen |
| `type '<text>'` | types into the focused text field (tap it first), spaces as they are; reads the screen first and refuses, sending no key, when nothing has focus (`nothing has focus`) or the focus is on a control that is not a text field, named by its label or class; printable ASCII only, another character is refused by name |
| `clear` | empties the focused text field, whatever it holds and wherever its cursor stands, so that `type` then replaces its text (the save form's default name); reads the screen first and refuses, sending no key, as `type` does; returns once the keys are sent, without a read after |
| `enter` | presses Enter in the focused text field (adds the name typed in the save form's "+" box, submits a sheet's box), then waits for the screen to settle as a tap does; prints what it caused and the labels on screen; reads the screen first and refuses, sending no key, as `type` does |
| `zoom in\|out [--at X,Y] [--steps N]` | two-finger pinch about a point (default the screen centre) |
| `wait-for <label> [--gone] [--timeout S]` | waits for a label to appear or go, prints the time waited |
| `build` | computes the build's identity (commit, uncommitted changes, native fingerprint), then builds the release with check hooks for the phone's architecture only, installs it and opens it on your check copy, or on a new one when the copy in place is an earlier agent's; run it in `nix-shell ../shell.nix`, in the background. It keeps the reservation while it runs. Refused while the owner records on their own data (a recording of yours on the copy is no obstacle), and stops within about 15 s once they start one or take the phone back |
| `adb <argument>...` | runs the toolkit's adb with the arguments as given, for what no other command does (`devcheck adb shell am crash com.zorzi.onfootrn`); prints adb's output and exits with its code |
| `build-has <string>` / `build-has --commit <rev>` | whether the installed JS bundle holds the string, for a build older than identities / whether the installed build holds the commit, from the identity `state` gives, or on a build without hooks the capture's last launch |
| `log [--area AREA]...` | the debug log's entries recorded since the check's first command, every process, oldest first, a header line opening each process and the gaps in place, then the capture's path; `--area` keeps one area (repeat it) |
| `native-errors` | Mapbox source/layer, `ReactNativeJS` and FATAL lines since the app's process started, positions redacted; exits 1 on any |
| `do '<step>'...` | runs steps in order in one command, each a quoted command line (`state`, `list`, `select`, `clear-selection`, `prepare-launch`, `snapshot`, `tap`, `wait-for`, `labels`, `shot`, `frames`, `crop`, `zoom`, `scroll`, `drag`, `flick`, `back`, `type`, `clear`, `enter`, `log`), each under a `[n/N]` header; every step is checked before the first runs, and the first failure ends the list with that step's exit code and the count not run |
| `video <name> [--tail MS] '<step>'...` | records the screen with scrcpy, from the PC, at up to 60 fps (a frame only when the screen changes) to `NN-name.mp4` while the steps run as `do` runs them, then MS more (1000 by default); prints each step's start in seconds into the video, then the video's path, frame count and length; keeps the video when a step fails, deletes it when it ends on another app; needs `scrcpy` on PATH (`nix-shell -p scrcpy`) |

Evidence lands in `.scratch/device-checks/<YYYY-MM-DD>/`, numbered in order.

Every read of the screen (`labels`, `shot`, `tap`, `wait-for`, `scroll`, `drag`, `back`, `enter`) goes
through the **reader**, the Appium UiAutomator2 server on the phone, which reads any screen in well under a
second, while Lacet records and while a walk moves too; a hook never uses it. A read starts it
when it does not answer (`reader … started in N s` on stderr; a restart mid-check is worth a line
in the report when it repeats), and `release` stops it. A reader that answers but cannot read, as
after an `adb install -r` or a USB replug, is restarted once (`reader was answering its status but
not reads: started in N s`). A read that fails again after that restart ends the command with
`the reader still … after a restart`: replug or reboot the phone, `blocked` until then. A toast on
screen does not fail a read, and its text is not in the read: take it from `frames`. A reader that is
missing or at another version fails pointing at Phone setup: `blocked`.

Every command but `route`, `reserve`, `queue`, `release`, `recover`, `build`, `walk status` and `walk stop`
first makes sure the **recorder** runs (`recorder started in N s` on stderr): a process on the host that
copies the app's debug-log entries from logcat into the **capture**, a plain file, from up to ten minutes
before its start (what logcat's buffer still holds of them) to `release`, which stops it, every process of
the app, and on again after the phone drops off. A recorder that died fails the next command with its
cause (`the recorder stopped: …`) and the one after starts it again: the capture holds nothing between the
two, so say so in the report.

### Looking and driving

What the app holds is read through hooks: `state` for the selection, the modes, the recording
and the screen's route, `list` for the ids, `snapshot` for what is persisted. The screen is
looked at with `labels`, acted on with `tap --until`, in batches with `do`. A tap returns once its
outcome is on screen, so the next command follows it straight away; what you wait for is a
label, named.

- **Look with `labels`.** It prints the `text` and `content-desc` of everything on screen, and the
  time the read took: a card's figures, a dialog, the rows of a list. A `shot` is for a claim
  about pixels (what is drawn, where, in which colour): it writes the same labels line beside a
  screenshot; read the `.half.png` it names (about a third of a full screenshot's tokens), and
  `crop` the shot to one control for a closer look.
- **Act with `tap --until`.** Labels come from the source (`grep -rn accessibilityLabel src`); a
  button made of an icon and a text answers to the text. A tap waits for its target to stand
  still, taps, then waits for the label named by `--until` to appear, or by `--until-gone` to go
  (a dialog or a sheet closing), and returns the moment it does; when it does not come, the tap
  fails with the time waited and the labels last seen. A tap that misses lists the labels it saw.
- **A tap with no label named waits for the screen to settle**, two reads in a row agreeing, and
  prints `settled`, `nothing changed` (the screen is as before the tap) or `not settled` at its
  4 s cap, then the labels line. Agreement is on labels and their bounds, so a change only pixels
  show (a map layer, a selected chip) reads as `nothing changed`: take a `shot` for it. Name the
  outcome with `--until` on a screen with a ticking text, the recording clock among them: it never
  settles and spends the whole cap.
- **Name the screen a step needs before the step.** A tap reads the screen in front: a target on
  a screen that has not started to appear fails at once with the labels seen. `back` waits for
  the screen to settle as a tap with no label named does. `type` reads the screen once and refuses,
  sending no key, unless a text field has the focus, so tap the field before you `type` into it;
  it returns once the text is sent, without a read after, and adds to what the field holds: `clear`
  first empties it, refused as `type` is. `enter` refuses as `type` does, then
  waits for the screen to settle as `back` does. `back` on the map leaves Lacet and
  fails with another app in front: relaunch it (Rules).
- **Batch with `do`** once you know the next steps: one call for the list, every step checked
  before the first runs, and the first failure ends it with that step's output, so no step acts
  on a screen you did not expect:
  `devcheck do "select trail 12" "tap 'Open map layers' --until 'Map layers'" "shot layers-open" back state`.
- **What moves is a strip**: `frames sheet-opens --count 6 --every 300` reads an animation or a
  camera ease as one image. A screencap takes its own time, so the times it prints, not
  `--every`, say when each frame was taken. A camera ease shows in no label, so where the camera
  ends (a fit after a selection) is the last frame of a strip taken across it: the ease is over
  when the last frames agree.
- **What moves faster than a strip is a `video`**: a glitch of a frame or two (a card after a
  `flick`, a jump at the end of an animation) falls between `frames`' screencaps, about 380 ms
  apart. `video flick-card 'flick 540,1300 540,2100'` records the steps at up to 60 fps; the step
  times it prints place each step in the video. Split it with `ffmpeg -i <video> -fps_mode
  passthrough <dir>/%04d.png` and read the frames around a step, or measure them with a script.
  What it shows is evidence; how the gesture feels stays the owner's.
- **Choose a launch with `prepare-launch`**, sent at any moment of the launch before: it holds until
  the next launch, unless a recording starts or ends in between, when the app chooses the splash
  again. That next launch uses it up: the app chooses for the one after 3 s after the map may show
  (after the hold, with one), or as the app is left when that comes first. A launch that ends before
  either, by a crash or a `force-stop`, leaves its splash to the one after. Close the app with the
  swipe from the app switcher (Rules), since Android ignores the choice, and shows `normal`, for an
  app whose process died while its card stayed there. The hold needs a process that starts with the
  launch: a swipe during a recording leaves the process alive, and nothing is held back then. A
  change of side (`reserve`, `release`, a `build` that makes a new copy) restarts the app's JavaScript
  with no splash and uses both up: prepare after it. Hooks answer during the hold, with the splash
  still up.
- **Pinch through `zoom`.** `zoom in --at 540,1200` writes two fingers to the touchscreen it
  finds in `getevent -pl`, scaled to that panel's own ranges; `--steps` sets how many moves.
- **Scroll with `scroll down` and `scroll up`**, for a claim about a list's screen or a long read
  in the app (the debug log). Each drags the largest list on screen by a third of its height and
  waits for it to settle, so the rows it prints overlap the ones before and none is skipped; at
  the end of a list the rows stay those of the scroll before. With the keyboard open the drag stays
  above it, and is refused, sending no gesture, when the list has no room there: `back` closes the
  keyboard. A long read is one `do` list of `scroll down` steps. The labels line gives every row's
  text, a detail repeated by many rows too.
- **Hold a finger down with `drag`**, for what shows only under it, such as the elevation graph's
  tooltip: `drag scrub 250,1900 800,1900 --hold 500`. It takes points because such a target may have
  no label: read them off a full-size `shot` (a `.half.png`'s pixels are half the screen's). The
  shot is taken once the hold is over, so a longer `--hold` gives a slow drawing time to finish, and
  the finger stays down the second or so the shot takes. What the lift causes is the next command's
  to read. How the drag feels stays the owner's.
- **Raw input, for what the toolkit lacks**: the app switcher (Rules), and
  `devcheck adb shell input keyevent 224` then `devcheck adb shell wm dismiss-keyguard` when the screen
  is off. If a PIN is asked, stop and report it.
- **The debug log is the first evidence for app behaviour: read it with `devcheck log`, or Read
  and grep the capture whose path `log` prints.** One entry per line, `<time> <pid> <level> <area>
  <message> <detail>`, positions redacted, so a grep line is evidence on its own; a line starting
  `--- ` is a gap (the phone or the recorder was away, and entries of that time may be missing)
  or, in `log`, a process header. `--area` narrows `log` (`--area hooks` for your hooks), and its
  header says when the recording began; for an older entry, or a build that predates the mirror
  (`log` says so), read the log in the app with `labels`: map card → **Settings** → **Debug log**
  (the build is not debuggable, so there is no `run-as` to pull its database).
- **Native side.** `devcheck native-errors` first. For more, `devcheck adb logcat -d -v time`
  (`ReactNativeJS` carries `console.log` from the release build, plus `Mapbox` and
  `AndroidRuntime`). Process deaths and their reasons:
  `devcheck adb shell dumpsys activity exit-info com.zorzi.onfootrn | head -40`. Crash stacks:
  `devcheck adb shell dumpsys dropbox --print data_app_crash`.

## Walks

The walker fakes the phone's position through the Appium Settings app. The mock replaces Google's
fused location, the source both the puck and recording read, so the app sees only the walk.

- **A route first.** `devcheck route 'climb then flat' 600 400:8% 200:noele 700` writes a straight
  route from Place du Capitole, Toulouse (a public place; `--from`, `--bearing`, `--ele` move it):
  stretches of `LENGTH`, `LENGTH:GRADE%` or `LENGTH:noele` (no elevation). Any GPX works as a
  route; pass it once with `--route FILE`, later moves reuse it.
- **A mark is a distance along the route** in metres; `--offset M` ends the move M metres to the
  right of the route (negative: left), for "Not on the trail" checks. `--accuracy M` sets the fixes'
  accuracy (default 4 m), for the accuracy gate and bad-GPS checks.
- **Between moves the phone stands still on its own**: Appium repeats the last fix every 2 s, and
  the last fix of a move carries no speed. Nothing of yours keeps running.
- **A jump** (`walk jump`, or the first move on a new route, which starts with a jump to its start)
  is refused while Lacet records: the fix gate recovers to a seek after two good fixes, so it
  would draw a straight line into the track under check. Pause, jump, then resume (a resume opens
  a new segment), or walk there at `fast`.
- One walk at a time: a second move is refused while one runs, and `walk stop` ends a moving walk only
  with `--force`. A walk also ends when the app leaves the copy or a build starts.

### Pace

Every move names its pace; there is no default.

- `walk` (1.4 m/s) for anything that reads pace: current pace, the Personal curve and the Form, and
  so every moving time. A chosen speed (`--pace 2.5`) builds a curve at a known pace.
- `fast` (8 m/s, recorded points about 16 m apart) for checks where only the place matters: the
  puck, the camera, distance and climbs left, off-trail. It distorts everything in the line above.
  An activity of 2 km or more enters the curve of the sport it is saved with, and of no other, so
  keep a fast recording under 2 km while a later claim reads that sport's times on the same copy.

## Test data

The copy opens with the owner's trails and activities: use them where any will do (a list, a rename, a
delete). Create your own, through hooks and with the map in front, when the claim needs a known shape or
when the report has to quote names or positions. Name them by what they test.

- **A trail**: `devcheck route '<what it tests>' <stretch>...` writes its GPX (Walks), then
  `devcheck import-gpx <that file> --difficulty Medium` imports it as `<what it tests>`,
  a hike unless `--sport` says otherwise, and prints `imported trail <id> …`; `select trail <id>`
  shows it on the map. The same GPX is the walk's route.
- **An activity**: recorded against a walk so the track has real shape, through hooks.
  1. Walk or jump to the start, `devcheck record start` (`--sport` for another sport than hike,
     `--with Ana --with Ben` for a company), then walk.
  2. `devcheck record pause`, then `record resume` or step 3. `state` says
     `recording: paused, agent session`; it stays one across a relaunch.
  3. `devcheck record save '<what it tests>'` saves it as `<what it tests>` with no
     effort (`--effort` to give one), the recording's sport (`--sport` to replace it) and
     company (`--with Ana --with Ben`), and no tag (`--tag snow`), linked to the trail shown, and prints `… saved as activity <id>`; or
     `devcheck record discard` when the check needs no saved activity.
- **An item's id**: the hook that made it prints it. For one of the owner's, or one made through the
  screen, query a `snapshot` (tables `trails`, `activities`, `companions`, `activity_companions`, `tags`, `activity_tags`).

A claim about the record button, the paused controls or the save form drives them with `tap`
(**Start recording**, then the start sheet's **Start now**: the sheet starts the recording by
itself 4 s after it opens, unless a sport such as **Sport Hike**, a companion's chip
(`Who is coming <name>`) or the "+" after them (`Add a companion`) is tapped first, which a check of
the sheet itself does at once; **Pause recording (press and hold)** `--hold 1500`, **Stop and save
recording**, then the save form). `state` calls that recording `not an agent session`; the `record`
commands drive it all the same, so `record discard`, with the map in front, ends it when the claim does
not. End it soon: as it may be the owner's hike, the app stays on the copy for it when they open it unplugged.

On the save form, the name field has no label of its own: tap it by the text it holds, the default
name `labels` shows (`<Sport> along <trail>`, or `<Sport> on <date>` with no trail), then
`clear` and `type '<what it tests>'`. `back` then closes the keyboard and leaves the form
open: do it before tapping anything lower, since a `tap` on a control the keyboard covers hits the
keyboard (T-183). Save with **Save**, the icon on the header's line, or with **Save activity**, the
button ending the form. The form's fields push that button below the screen: `scroll down` until
**Discard activity**, under it, shows. Before that, a tap on **Save activity** lands on the screen's
title, which reads the same, and does nothing.

A claim about the picker, the trail form or the delete dialog drives them with `tap` the same way:
map card → **Trails** or **Activities** → the row's **Trail actions** or **Activity actions**. For
the picker and the trail form, `stage-gpx` the route's GPX first: Trails → **Add a GPX file** opens
the picker, which lists it under Downloads (**Show roots** when it opens elsewhere) by the name
`stage-gpx` printed, and the trail it imports is named by the GPX's title.

## Phone setup

Done once, already in place on 2026-11-06 (Appium Settings 8.2.1) and 2026-11-14 (the reader,
UiAutomator2 server 10.6.6). The walker and the reader check it and point here when it is missing:

- Developer options → **Disable permission monitoring** on (OnePlus; without it adb cannot grant
  mock location).
- Appium Settings installed: the `settings_apk-debug.apk` asset of the latest release of
  `appium/io.appium.settings` on GitHub, then `devcheck adb install -r` it.
- `devcheck adb shell pm grant io.appium.settings android.permission.ACCESS_FINE_LOCATION` (and
  `ACCESS_COARSE_LOCATION`, `ACCESS_BACKGROUND_LOCATION`), then
  `devcheck adb shell appops set io.appium.settings android:mock_location allow`.
- The reader, pinned at release `v10.6.6` of `appium/appium-uiautomator2-server` (installed
  2026-11-14): its two assets `appium-uiautomator2-server-v10.6.6.apk` (SHA-256 `8ff760a2…c80d`) and
  `appium-uiautomator2-server-debug-androidTest.apk` (`e6f72928…1e1c`), each through
  `devcheck adb install -r <apk>`. The toolkit refuses another version: an
  update is a deliberate change of this line and of `PINNED_READER_VERSION` in
  `tools/device-check/readerState.ts`.
- The reader allowed background activity (set 2026-11-14): App info of
  `io.appium.uiautomator2.server` (`devcheck adb shell am start -a android.settings.APPLICATION_DETAILS_SETTINGS -d package:io.appium.uiautomator2.server`)
  → **Battery usage** → **Allow background activity** on → **Allow**. Without it OxygenOS's
  battery manager freezes the server 10 s after each read and the next read stalls for seconds; the
  toolkit then fails pointing here. The deviceidle whitelist and the background appops do not stop
  the freeze.
- `ffmpeg` on the host, for `shot`'s half-width copy and `crop` (the system ImageMagick has no PNG
  support).
