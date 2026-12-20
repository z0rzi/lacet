---
status: done
blocked_by: []
---
# 01: an agent reserves the phone, passes its code, and gives it back

**What to build:** `devcheck reserve` gives the phone to one agent and prints a short code. Every command that uses the
phone takes it (`devcheck --as k7 tap 'Save'`) and is refused without it, in the words the spec and the
Ticket give. The phone is freed by `release`, at once when the holder's session is closed, or after ten
minutes of silence, a running command never counting as silence. `release` takes over what `cleanup` does
today, stops the mock position too, then frees the phone. The app is not changed here: checks still run
on the owner's data, under the prefix rule.

- [x] The reservation module is tested on real files in a temporary folder, with a fake clock and fake processes
- [x] Every cell of the spec's table (phone's state by code) is a test, the owner's column aside (Task 09)
- [x] Two real processes that reserve at the same instant: one gets the phone, the other is refused
- [x] A refusal names the holder's branch, since when, and the queue command
- [x] A holder whose session process is gone, or whose id now belongs to another process, is freed at once
- [x] A holder is freed after ten minutes without a command, and never while one of its commands runs
- [x] An expired code carries on when nobody reserved since, and is refused as expired otherwise
- [x] Every registry entry declares what it needs, `do` and `video` taking the code once; `route` runs without one
- [x] `release` frees the phone even when a cleaning step fails, and names the step; `cleanup` is gone from the usage text
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, decided by the agent: an expired code stays dead once another agent has reserved, even after that agent released. Undo: the `overtaken` flag in `reservation.ts`.
- 2026-12-19, decided by the agent: `release` is refused while another command of the same holder runs, a walk aside, so a background `build` never installs under the next agent. Undo: `requireNoneRunning` in `release.ts`.
- 2026-12-19, decided by the agent: a killed command counts as ended when a toolkit run first sees it gone. Undo: `settled` in `reservation.ts`.
- 2026-12-19, decided by the agent: a code is three characters, so an old one rarely matches a new one. Undo: `newCode` in `reservation.ts`.
