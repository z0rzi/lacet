---
category: enhancement
size: S
triage: ready-to-implement
priority: now
origin: agent
filed: 2026-12-18
from: docs/tickets/map/T-191-flicked-down-from-open-the-map-card-shows-taller-than-open.md
blocked_by: []
---
# T-193: devcheck can flick and record a 60 fps video of what the flick does

T-191 and T-192 are one-frame glitches of the map card after a flick. Seeing them takes a
recording at the display's rate, and reproducing them takes a flick: the toolkit has neither.
`frames` is bounded by screencap, about 380 ms a frame (T-181, which left a faster capture out of
its scope); `drag` holds the finger still before lifting, so it never flings; the skill allows raw
`input` only for the app switcher. The phone's own `screenrecord` is present but SELinux-blocked
for the shell user (`ls -l /system/bin/screenrecord` prints `?????????`). scrcpy 5.0.1, run from the
PC (`nix-shell -p scrcpy`), recorded the owner's flicks on 2026-12-18 at up to 60 fps, 1072x2400,
a frame only when the screen changes.

## Brief

**Summary:** two commands: `flick` throws the finger across the screen as a quick swipe, and
`video` records the screen at up to 60 fps while a list of steps runs, so a check can reproduce a
gesture's glitch and read it frame by frame.

**Desired behaviour:**
- `flick <X,Y> <X,Y> [--ms MS]`: one swipe from the first point to the second in MS ms (80 by
  default, 10 to 500), lifted at its end, so the app sees a fling. Refused, with nothing sent, when
  a point is off the screen or another app is in front. A `do` step.
- `video <name> [--tail MS] <step>...`: checks every step as `do` does before anything runs,
  starts scrcpy recording to `NN-name.mp4` in the evidence folder, runs the steps as `do` does
  (On Foot or an allowed screen in front before each), waits MS (1000 by default, 0 to 10000),
  then stops the recording. It prints each step's start, in seconds from the start of the
  recording, then the video's path, its frame count and its length. A step that fails ends the
  list as in `do`; the video is kept and its exit code is the step's. A video that ends with
  another app in front is deleted, as `frames` deletes its burst. Not a `do` step itself.
- scrcpy runs on the toolkit's adb and the phone's serial. When `scrcpy` is not on PATH, `video`
  refuses before any step, naming `nix-shell -p scrcpy`.

**Key interfaces:**
- `flickPlan`: the swipe's `adb shell` line, and the check of its duration; unit-tested
- `videoPlan`: scrcpy's arguments, the check of the tail, the step times as printed; unit-tested
- `cli.ts`: `video` beside `do`, both running steps through `runSteps`

**Acceptance criteria:**
- [ ] Test-first: `flickPlan` gives `input swipe 540 1300 540 2100 80` for those points and the default, and refuses an off-screen point and a duration out of range
- [ ] Test-first: `videoPlan`'s scrcpy arguments record to the file named, with no window, no audio, no control, 60 fps at most, on the serial given
- [ ] `video` refuses a list holding `video` or `do`, and an unknown step, before recording
- [ ] The skill's command table lists both, and its driving advice says a fast gesture's glitch is read from a `video`
- [ ] `npm run verify` green
- [ ] Device: `video flick-check 'flick 540,1300 540,2100'` on the open map card records the card falling, its frames read with ffmpeg

**Out of scope:**
- Reading the card's position out of the frames: the analysis belongs to the check that needs it
- Adding scrcpy to the build's nix shell
