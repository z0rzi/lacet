---
category: bug
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-13
from: docs/specs-archives/2026-12-11-feature-folders.md
blocked_by: []
---
# T-181: devcheck frames delivers frames far slower than --every asks, without a warning

From the retrospective of feature-folders (squashed `00cef5d`). In its final check (2026-12-11),
`devcheck frames open-people --count 6 --every 80` gave frames about 380 ms apart, not 80, and
said nothing about it. The strip missed the transition it was meant to catch, and the agent had to
run a second strip, offset, to catch it.

Checked against the code, 2026-12-13 (`frames`, `tools/device-check/frames.ts`): the frames are
taken one after the other, each an `adb exec-out screencap -p` awaited before the next is due, so a
frame is never taken sooner than the previous screencap ends. About 380 ms is supposed to be
screencap's own time on this phone, not measured apart from this check. `checkBurst` accepts any
`--every` of 0 or more. The output's last line lists each frame's start time
(`frames at 0.00 s, 0.38 s, …`), but nothing compares it with what was asked, and the skill's
command table promises "N screenshots (2 to 10) MS apart".

## Brief

**Summary:** `frames` says how far apart its frames really were, and warns when that is slower than
`--every` asked.

**Current behaviour:** with `--every` below the time a screencap takes, the frames come at the
screencap's pace (about 380 ms on the owner's phone), and the output lists their times with no
warning.

**Desired behaviour:**
- The output gives each frame's gap from the previous one beside its time.
- When the frames came further apart than `--every` asked, by more than a small tolerance, the
  output ends on a warning naming the interval asked and the interval achieved, and that a shorter
  `--every` will not help. The burst is kept: its frames are still evidence.
- With `--every` at or above the achieved pace, the output is as today plus the gaps, no warning.
- The device-check skill's `frames` line says the frames are at most as fast as one screencap.

**Key interfaces:**
- `frames`: its returned text
- `framesPlan`: a pure helper that turns the frame times and the asked interval into the gaps and the
  warning, unit-tested

**Acceptance criteria:**
- [ ] Test-first on the helper: times 0, 380, 760 with 80 asked give gaps of 380 and a warning naming 80 and 380; times 0, 300, 600 with 300 asked give no warning
- [ ] `frames`'s output shows each frame's gap and, when slower than asked, the warning
- [ ] The device-check skill's command table and its strip advice state the floor
- [ ] `npm run verify` green
- [ ] Device: `frames x --count 3 --every 50` prints the warning with the achieved interval

**Out of scope:**
- A faster capture (screen recording, a burst on the phone)
- Refusing a short `--every` before the burst: the floor is only known once frames are taken
