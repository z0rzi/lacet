---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-14
blocked_by: []
---
# T-187: two agents drive the phone at once: devcheck locks it for one, and the others wait their turn in a queue

Owner's wish, from the retro of rating-and-weather (2026-12-14): lock the phone's use to one agent,
with a FIFO queue for any other agent that wants it.

**What was seen, 2026-12-13.** rating-and-weather's final check was dispatched while the agent of the
T-122 worktree was installing its own build on the phone and testing it. The orchestrator's
`devcheck state` hung past its 120 s timeout; the check agent's own `devcheck state` printed `phone
unreachable: waiting up to 240 s`, then `phone gone: no device after one reconnect and 4 minutes of
waiting in all`, exit 3, and every claim came back `blocked`. Meanwhile T-122's recorder (pid 1151440,
started from that worktree) held `adb -s SWWC4HEIYHZPQWZX wait-for-device`. Nothing told either agent
the other was on the phone; the owner stepped in ("wait for the other agent to finish, then take over
the phone"), and the check was re-dispatched once the T-122 session went idle and its recorder was
gone.

**What is wanted.** The first `devcheck` command an agent sends takes the phone: a per-phone lock
naming who holds it and since when. `cleanup` gives it back. While it is held, a command from another
agent does not touch the phone: it joins a FIFO queue and gets the phone in its turn, first come,
first served.

**What the toolkit has today.** Per-phone state lives in `tools/device-check/phoneStore.ts`, under
`$XDG_RUNTIME_DIR/on-foot-device-check/`: the walk's move lock (`<serial>.lock`, so one walk moves at a
time), the recorder's lock and capture, and the reader's and recorder's start locks (`'wx'` files
holding a pid). The walker, the reader and the recorder are shared by every worktree on purpose. "Two
agents on one phone" was put out of scope by the device-check-speed, check-hooks and app-log-capture
specs (`docs/specs-archives/2026-11-14-device-check-speed-design.md`,
`2026-11-15-check-hooks-design.md:329`, `2026-11-15-app-log-capture-design.md:178,190`); this Ticket
takes it up. Every command goes through `cli.ts` / `commandLine.ts`, `build` installs over the phone,
and `.claude/skills/device-check/SKILL.md` (Rules, The toolkit) would document the lock and the queue.

## Open decisions

- Who holds the lock: a worktree, a process tree, or an id the agent passes, since an agent's commands are separate processes and two agents can share one worktree: *fine for grilling*
- A held lock whose holder is gone (session ended, crashed, no `cleanup`): how it is found stale and released: *fine for grilling*
- A queued command: it blocks until its turn (and up to how long), or it refuses at once with its place in the queue and the agent retries: *fine for grilling*
- Which commands need the lock (`route`, `walk status`, `build` from another checkout, a raw `adb` call outside the toolkit): *fine for grilling*
