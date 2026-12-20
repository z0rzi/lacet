---
category: bug
size: S
triage: rejected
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

## Investigation (2026-12-20), on the owner's phone, reads only

**Reproduced.** The app's process started at 14:46:41. At 15:01:39 `devcheck native-errors` printed
`Lacet pid 26377, start not in logcat: no native errors`.

**Cause.** `reportNativeErrors` reads three buffers in one `logcat` call, and `coldStartTime` looks in it for
the debug-log mirror's `launch cold start` line, which is written to the `main` buffer. The buffers rotate
apart, each 256 KiB:

| Buffer | Oldest line, any process | Oldest line of the app's pid |
| --- | --- | --- |
| `main` | 14:59:14 (2.5 min back) | 14:59:58 |
| `system` | 14:19:45 (42 min back) | 14:46:41, the process's start |
| `crash` | the day before | none |

So the read reaches back to the launch through `system` while `main`, where the start line and the errors are,
holds the last minutes only. `start not in logcat` is then true of the errors too: a Mapbox or `ReactNativeJS`
error older than `main` reaches is gone, and the report still says `no native errors`.

**Ruled out:** the `--pid` filter (the line is absent without it too, `main` not reaching that far).

## Rejected

Duplicate of T-115, which moves `native-errors` off logcat's rotating buffer and now also asks it to say how far back its read reaches (owner, 2026-12-20).
