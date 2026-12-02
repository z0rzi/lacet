# Plan: activity-sport

1. **01: every activity, recording and trail has a sport, read from one list**. Blocked by: nothing.
2. **02: a card and a list row show the sport**. Blocked by: 01.
3. **03: the jump rule allows 100 km/h, whatever the sport**. Blocked by: nothing.
4. **04: ▶ opens the start sheet, and the recording carries the sport chosen**. Blocked by: 01.
5. **05: the recording's card has a title line, and its pencil changes the sport**. Blocked by: 04.
6. **06: the save form shows the sport and opens on a default name** (T-30, folded in). Blocked by: 04.
7. **07: a trail is given its intended sport on import and on edit**. Blocked by: 04.
8. **08: the Personal factor is per sport, and a ride shows no moving time**. Blocked by: 05.
9. **09: pace or speed is remembered per sport**. Blocked by: 04.
10. **10: final check on the phone**. Blocked by: 01 to 09.

## User checks

Each needs the owner's phone with the integrated build installed.

- The start sheet does not get in the way of a quick start: the owner's own judgement, over a few
  real starts.
- A real ride with a descent above 36 km/h is recorded whole: a bike, and a hill.
- On a real run, the moving time is believable from the first kilometre: a trail with an elevation
  profile, followed at a run.

The device criteria an agent can confirm are the final check's, Task 10. What the owner does not
confirm before the Close-out is left owed in `docs/device-checks.md`.

## Order and parallelism

- 01 and 03 start at once. 03 touches the fix gate alone and meets nothing else.
- 01 is the prefactor: the list of sports, its storage and its gate land before any screen, so
  every later Task reads a sport that already exists everywhere and is guarded from its first
  line. It shows nothing by itself; its tests are its proof.
- 02 and 04 start once 01 is in. 05, 06, 07 and 09 start once 04 is in; 08 waits for 05, which
  brings the change of a session's sport that makes the history read again.
- 04, 06 and 07 each add a sport to one check hook, in the same hooks module and the same toolkit
  command file, in different hooks. Merge 04 first, then 06, then 07.
- 04 and 09 both change the persisted preferences, in different fields (the last sport used, the
  pace-or-speed choice). Merge 04 first.
- 05 and 08 both touch the recording store: 05 the session's sport, 08 when the history is read.
  08 is blocked by 05 for that reason.
- 02 and 05 both show the sport as an accent-coloured word, on different rows: the shared title row
  for 02, the recording's title line for 05. Whichever lands second reuses the first's text style.

## Checks on the phone

Only 10 does device work, once, on the integrated build. The migration has no test that replays
it (that seam is T-132's): its first criterion, on the owner's own stored activities and trails, is
the evidence. A mock ride needs the toolkit's fast pace; whether it can exceed 36 km/h decides how
much of 03 the phone can show, the rest being the gate's tests.

## Risk

- 04 puts a sheet between ▶ and the start. The start path holds a serial queue, a concurrent-tap
  rule and prompts that must never sit inside the queue: the sheet stays outside it, after the
  prompts and before the existing start.
- 01's gate is a text heuristic over comparisons to five short words, two of them common (`run`,
  `walk`). If it flags honest code, it is narrowed, not silenced.
