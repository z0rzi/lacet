---
category: bug
size: S
triage: needs-investigation
priority: later
origin: agent
filed: 2026-12-08
from: feature-list
blocked_by: []
---
# T-170: devcheck native-errors loses the app's process start once more log is written

Seen in feature-list's final check, 2026-12-08: in one run, `devcheck native-errors` first printed
`started 12-08 22:16:27.806`, then later `start not in logcat`, while the logcat buffer still
reached back to 22:14:00. Once more log is written the command no longer finds the app process's
start, so it may check the wrong window or none.

Reproduce: start the app, run `native-errors`, drive a few screens (pushes, menus), run
`native-errors` again.

**Triage, 2026-12-10.** `native-errors` reads `logcat -d -b main -b system -b crash --pid=<pid>` and
takes the start from `coldStartTime`: the first cold-start entry of the app's own debug-log mirror
in that read. Why that entry goes missing while the buffer still reaches before it is not shown: the
next dig compares the raw read of two runs, around the launch line, with and without `--pid`.

**Triage, 2026-12-10.** T-115 moves native errors off logcat's buffer; its reading from the capture may change or remove this bug.

