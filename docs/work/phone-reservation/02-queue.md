---
status: done
blocked_by: [01]
---
# 02: a refused agent waits its turn in a queue

**What to build:** `devcheck queue`, left in the background, prints the agent's place, waits, reserves the phone at its
turn, prints the time and the code, and ends, which wakes the agent. First come, first served.

- [x] Three waiting agents get the phone in their order of arrival
- [x] A waiting command that was stopped loses its place and is skipped
- [x] A phone that comes free goes to the first in the queue, never to a `reserve` sent at that moment
- [x] With the phone unplugged, the first in the queue keeps its place and says what it waits for
- [x] The command ends on one line with the time and the code, and that code works
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, decided by the agent: an expired code still works while agents queue, as long as nobody has reserved since (about 2 s on a plugged phone). Undo: `holderFor` in `reservation.ts`.
- 2026-12-19, decided by the agent: a waiting agent whose session is closed is skipped, and its command ends with an error. Undo: the queue filter in `settled`, `reservation.ts`.
- 2026-12-19, decided by the agent: the toolkit remembers the last phone it used, so an agent that arrives while the phone is unplugged gets its place at once. With no phone seen since the state folder was last cleared, the order is not kept until it is plugged in. Undo: `phoneToQueueFor` in `reservationCommands.ts`.
- 2026-12-19, decided by the agent: a waiting command looks at the phone every 2 s. Undo: `LOOK_EVERY_MS` in `reservationCommands.ts`.
- 2026-12-19, for Tasks 07 and 09: `obstacle` in `queue()` (`reservationCommands.ts`) is where the owner's recording and the owner's ten minutes plug in.
