---
category: enhancement
size: M
triage: ready-to-implement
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

**What was wanted at filing** (the Brief below replaces it). The first `devcheck` command an agent sends takes the phone: a per-phone lock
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

## Grilled with the owner, 2026-12-19

The lock became a **reservation** an agent takes on purpose (`GLOSSARY.md`; not "claim", which is what a
device check confirms), and the owner added a copy of their data for agents to work on. The owner chose
to build both here, rather than the copy in a Ticket of its own.

What the grilling found:

- **Sub-agents cannot be told apart from their session.** A sub-agent's shell has the same
  `CLAUDE_CODE_SESSION_ID` and `CLAUDE_PID` as the session that started it, with nothing naming it. Hence
  the code passed on every command.
- **A background command wakes a sub-agent.** Tested: a sub-agent left a 45 s command in the background,
  ended its turn, and was woken about 3 s after the command ended. A wait of an hour or more is untested.
  A foreground command is stopped after 2 minutes by default, 10 at most.
- **The app can copy its data out, not work on a copy.** `copyDatabaseInto` (`VACUUM INTO`) and the
  `snapshot` hook do the first half. `src/data/db/client.ts` opens `onfoot.db` once, as the module loads,
  so changing sides takes a restart. A background location delivery starts a JS runtime of its own, which
  has to open the same side. A copy of the database was 2.8 MB on 2026-12-18.
- **Why a copy rather than a backup put back:** after a crash, a later restore would overwrite whatever
  the owner recorded since.
- **Offline maps are outside the database**, keyed by trail id. Deleting a trail deletes its maps, and a
  test trail on the copy can take the id a real trail gets later.
- **The debug log is in the database**, so a check's entries stay on the copy. `devcheck log` reads the
  recorder's capture.
- **Debug code is left out at build time.** `EXPO_PUBLIC_DEBUG_CHECK_HOOKS` guards the `require` of the
  dispatcher in `app/_layout.tsx`, held by `src/architecture/checkHooksGuard.ts`. The Android receiver of
  `modules/check-hooks` is in every build, never registered without the dispatcher.

Dropped: a `devcheck keep` command for the owner to hold the phone (they would not use it; unplugging the
phone or tapping the tag does it). A backup put back after the check. A full-width banner, which would
shift every screen a check looks at.

## Brief

**Summary:** one agent at a time uses the phone, through a reservation and a queue, and it works on a copy of the owner's data that is thrown away afterwards.

**Current behaviour:** any agent's `devcheck` command reaches the phone at any time. Two agents at once break each other's checks, and nothing tells either of them. Checks run on the owner's real data, protected by the `DEVCHECK ` prefix and by a `cleanup` the agent has to think of.

**Desired behaviour:**

*Reservation*
- `devcheck reserve` gives the phone to the agent and prints a short code. Every command that touches the phone takes it (`devcheck --as k7 tap 'Save'`), reads included; only `route` needs none. `do` and `video` take it once for their list. The owner in a terminal reserves like any agent.
- Without a code, a command is refused: "You need to reserve the phone before you can run anything on it".
- `reserve` on a phone already taken is refused at once, naming the holder (its checkout's branch) and since when, and the command that enters the queue.
- `devcheck queue`, left running in the background, prints the agent's place, waits its turn first come first served, then reserves the phone, prints the time and the code, and ends. Stopped, it loses its place. With the phone unplugged, `reserve` fails as `phone gone` does, and an agent in the queue keeps its place.
- The phone is freed by `devcheck release`, at once when the holder's session is closed, or after 10 minutes with no command. A command still running (a walk, a build) is not silence; sleeping, or waiting for the owner's answer, is.
- An expired code still works while nobody else has reserved. Otherwise it is refused as expired, with the holder and the queue command.
- Nobody can reserve while a recording of the owner's is live: the refusal says so.
- `build` needs the reservation from start to finish.
- `devcheck adb …` checks the code, then passes the command to the SDK's adb. The skill forbids calling adb directly.

*Copy*
- `reserve` copies the trails, activities, settings and the rest of the database, and the app restarts on the copy. `release` stops the fake position and any test recording, throws the copy away, stops the reader and the recorder, keeps the capture, and the app restarts on the owner's data. It replaces `cleanup`. A holder gone without `release` is cleaned up by the next `reserve`.
- One mark on the phone says which side the app is on. It is read before the database opens, in a background start too, so no part of the app is on the other side.
- On a build that cannot make a copy, `reserve` says so and the copy is made at the end of `devcheck build`.
- On the copy, agents change anything; the `DEVCHECK ` rule goes. Off the copy, the app refuses every write a hook asks for, except `recover`.
- The owner's offline maps cannot be deleted from the copy. Those downloaded during the check can, and go at `release`.
- The owner's names and positions still stay out of reports and Tickets.

*The owner takes the phone back*
- On the copy, a small floating tag at the very top of every screen reads "Check copy", with the button "Back to my data". It moves nothing on the screen, asks for no confirmation, and `tap` refuses it.
- Tapping it stops a test recording, restarts the app on the owner's data and ends the reservation: the agent's next command says the owner took the phone back, and it reserves again and starts over. The queue resumes 10 minutes later, or when a recording the owner started ends.
- Opening the app on the copy with the phone unplugged, from the background too, returns to the owner's data by itself.
- Every copy thrown away is kept on the phone for 7 days from then. `devcheck recover` lists the activities found only in a kept copy (name, distance, the copy's day), and `devcheck recover <n>` adds one to the owner's data, changing nothing else.

*Builds*
- The copy, the tag and the recovery are behind `EXPO_PUBLIC_DEBUG_CHECK_HOOKS`: a build without it holds none of them, and its database opening has no debug branch.

**Key interfaces:**
- The toolkit's command registry: each command declares whether it needs the phone, as it declares whether it starts the recorder
- The toolkit's per-phone store: the reservation and the queue, beside the walk's move lock and the start locks, which stay
- The check hooks' guards: "on the copy" replaces `devcheckOnly`
- The database client and the two persisted stores: which side they open
- ADR 0004: amended, the copy being what protects the owner's data
- The device-check skill and its brief: reserve, queue, release, `devcheck adb`, no `DEVCHECK ` rule

**Acceptance criteria:**
- [ ] Goes through `/to-spec`: the spec carries `## Existing shape` and `## Failure modes` (a crash between the copy and the restart, the phone unplugged while held or queued, a full disk, a holder that comes back late)
- [ ] Every combination of the phone's state (free, held, expired, held by the owner after the tag, owner recording) and the caller's code (none, current, expired) has one outcome, as a tested table
- [ ] Two `reserve` at the same instant: one gets the phone, the other is refused
- [ ] Three agents in the queue get the phone in their order; one stopped is skipped
- [ ] A holder whose process is gone is freed at once; a silent one after 10 minutes; one with a command running is not
- [ ] With the app off the copy, every write hook but `recover` is refused, whatever the name
- [ ] Deleting a trail on the copy leaves the owner's offline map of it in place; a map downloaded on the copy is gone after `release`
- [ ] `recover` adds the chosen activity and changes nothing else
- [ ] The architecture gate fails when the copy, the tag or the recovery can be loaded outside the build switch
- [ ] A bundle built without the switch does not hold "Check copy"
- [ ] The skill, its brief, ADR 0004 and the docs naming `cleanup` or the `DEVCHECK ` rule describe the new way
- [ ] `npm run verify` green
- [ ] Device: after a check that renames and deletes the owner's trails, `release` shows the owner's data as it was before `reserve`
- [ ] Device: the app killed by `am crash` while on the copy comes back on the copy, a background start included
- [ ] Device: a second session in the queue for an hour or more is woken and gets the phone when the first releases it
- [ ] Device: tapping the tag returns to the owner's data, and the agent's next command says so
- [ ] **User:** unplug the phone while the app is on the copy, open the app: your own data is there, with no tag

**Out of scope:**
- Taking the native receiver of `modules/check-hooks` out of the public build: T-136
- The command registry's rework: T-194, done first
- T-179, T-183 and T-185, to be read again once the `DEVCHECK ` rule is gone
- Two sub-agents sharing one code, which the toolkit cannot tell apart

### Big picture

"You" is the owner; 🤖 marks what the AI decided and the owner approved.

**Reserving and waiting**

- An agent reserves the phone before it runs anything on it; without that, every command is refused
- The word is "reserve", since "claim" already means a thing to verify
- reserve prints a short code, and the agent passes it on every command
- When the phone is already reserved, the agent is refused at once and told how to enter the queue
- 🤖 The queue is one command left in the background; at its turn it reserves the phone and prints the code
- 🤖 Nobody can reserve the phone while you are recording

**Giving it back**

- The phone is freed by hand, when the session ends, or after 10 minutes with no command

When the phone is freed:

```
if agent.runs("release"):
  free(phone)
elif holder.session is closed:
  free(phone)  # at once
elif holder.silent_for > 10 min:
  free(phone)
```

The holder comes back after 10 minutes:

```
🤖 if nobody reserved(phone) since:
  🤖 accept(old_code)  # it carries on
🤖 else:
  🤖 refuse("your reservation expired", show=queue_command)
```

- 🤖 A walk or a build still running is not silence; an agent that only sleeps for 10 minutes loses the phone
- 🤖 An agent that asks you something and waits 10 minutes loses the phone too
- The toolkit cleans the phone between two agents, always, by throwing the copy away

The toolkit, always:

```
release(code):
  clean(phone)
  free(phone)
reserve():
  if previous.left_without_release:
    clean(phone)  # crash, or 10 min of silence
  give(phone, new_code)
clean(phone):
  stop(fake_gps)
  - discard(test_recording)
  - delete(DEVCHECK_items)
  + throw_away(the_copy)  # recording and test items go with it
```

**The rules**

- 🤖 Every command that touches the phone needs the reservation, even just reading the screen
- 🤖 A build holds the phone from start to finish, 1 to 3 minutes
- Raw adb goes through devcheck adb, which checks the code; the skill forbids calling adb directly
- T-194 is done first, on its own
- A build without the debug switch holds no copy, tag or recovery code, checked on a real build
- The native debug part leaves the public app in T-136

**Your data**

- Agents work on a copy of your data, and your real data is never touched

Agents work on the copy:

```
reserve():
  the_copy = copy(trails, activities, settings)
  app.restart(on=the_copy)
agent.changes(the_copy)
release():
  throw_away(the_copy)
  app.restart(on=your_data)  # never touched
```

- Agents change anything on the copy, and the app refuses every change outside it; the DEVCHECK names go
- 🤖 Agents cannot delete your offline maps, and the ones they download go at release
- The copy is part of T-187, so the queue arrives with it
- A banner says the app is on the copy, and the app goes back to your data by itself when you open it unplugged

The app opens, and the tap:

```
app.opens():  # from the background too
  if on_the_copy and phone.unplugged:
    app.restart(on=your_data)
  elif on_the_copy:
    show(tag)
tag.tapped():
  🤖 stop(test_recording)  # it stays in the kept copy
  app.restart(on=your_data)
  🤖 cancel(reservation)  # "the owner took the phone back"
  queue.waits(10 min)
  if you.recording:
    queue.waits(until=recording.ends)
```

- The banner is a small floating tag at the very top, which moves nothing on the screen
- You tap the tag: the phone is yours for 10 minutes, longer while you record, then the queue resumes
- 🤖 The interrupted agent is told you took the phone back, and starts its check over
- A copy thrown away is kept on the phone for 7 days
- 🤖 Every copy is kept for 7 days, not just the last one
- You get a hike back from a kept copy by asking an agent, which runs devcheck recover

The tag, as drawn: a small rounded label centred at the very top, over the map and its pill, reading
"🧪 Check copy · Back to my data", the second part underlined as the button. Nothing under it moves.
