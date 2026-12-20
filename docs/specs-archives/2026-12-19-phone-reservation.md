---
date: 2026-12-19
closes: [T-187]
---
# One agent at a time on the phone, on a copy of the owner's data

## Problem Statement

The owner runs several agents at once and has one phone. Any agent's `devcheck` command reaches that
phone at any time. On 2026-12-13 one agent was installing its build while another started a final check:
the second waited four minutes on a phone that was never going to answer, reported every claim
`blocked`, and the owner had to step in. Nothing had told either agent about the other.

Those checks also run on the owner's real trails, activities and settings. What protects them is a name
prefix and a clean-up the agent has to think of. Agents therefore stage invented data for every check,
and a check that is cut short leaves its traces in the owner's app.

## Solution

An agent takes a **reservation** before it uses the phone, and gets a short code it passes on every
command. Without one, commands are refused. While the phone is reserved, another agent is refused at once
and told how to enter a queue, which wakes it when its turn comes. The phone is given back by hand, when
the holder's session ends, or after ten minutes of silence.

During a reservation the app works on a **check copy** of the owner's data. Agents change anything there.
The copy is thrown away at the end, and the owner's data was never touched. A small floating tag says the
app is on the copy and takes the owner back to their data in one tap. The app also goes back by itself
when the owner opens it unplugged. A copy thrown away is kept seven days, so a hike recorded on it by
mistake can be brought back.

A build made for anyone else holds none of this.

## User Stories

Reserving

1. As an agent, I want to reserve the phone with one command, so that no other agent disturbs my check.
2. As an agent, I want a short code printed when I reserve, so that the toolkit knows each of my commands is mine.
3. As an agent, I want a command sent without a reservation refused with the command to run first, so that I learn the rule from the error.
4. As an orchestrator, I want to hand my code to the agent I dispatch, so that it carries on with my reservation.
5. As an agent, I want a list of steps to take my code once, so that a batch stays short.
6. As an agent, I want to write a route without reserving, so that I prepare a check while I wait.
7. As an agent, I want two reservations sent at the same instant to give the phone to one of us only, so that the rule holds under a race.
8. As an agent, I want to send a raw adb command through the toolkit with my code, so that what the toolkit lacks is still protected.

Waiting

9. As an agent, I want to be refused at once when the phone is taken, with who holds it and since when, so that I do not hang on a busy phone.
10. As an agent, I want one command that waits for my turn in the background, so that I am woken instead of trying again.
11. As an agent, I want to see my place in the queue, so that I can report it.
12. As an agent, I want the queue to reserve for me at my turn and print the code, so that nobody takes the phone in between.
13. As an agent, I want the queue served in order of arrival, so that I am not overtaken.
14. As an agent, I want a waiting agent that was stopped to be skipped, so that the queue never waits on nobody.
15. As an agent in the queue, I want to keep my place when the phone is unplugged, so that a loose cable costs nothing.

Giving it back

16. As an agent, I want one command that cleans the phone and gives it back, so that ending a check is one step.
17. As an agent, I want the phone freed at once when the holder's session is closed, so that a crash does not block me.
18. As an agent, I want the phone freed after ten minutes without a command, so that a forgotten release does not block me.
19. As an agent, I want my running walk or build never counted as silence, so that a long command keeps the phone.
20. As an agent back after more than ten minutes, I want my code to work when nobody reserved since, so that I carry on where I was.
21. As an agent back too late, I want to be told my reservation expired and who holds the phone, so that I queue again instead of guessing.
22. As an agent, I want the phone clean when I get it, whatever the one before me did, so that my check starts from a known state.

The copy

23. As the owner, I want agents to work on a copy of my data, so that nothing they do reaches my trails, activities or settings.
24. As an agent, I want the owner's real trails and activities on the copy, so that a check runs on realistic data without staging it.
25. As an agent, I want to rename, edit and delete anything on the copy, so that a check of those screens needs no invented item.
26. As the owner, I want the app to refuse every change an agent sends when it is not on the copy, so that a mistake in the toolkit cannot reach my data.
27. As the owner, I want my offline maps kept whatever an agent deletes on the copy, so that I never download them again because of a check.
28. As the owner, I want the maps an agent downloaded removed at the end, so that checks do not fill my phone.
29. As the owner, I want my names and positions to stay out of reports and Tickets, so that a public repo never holds them.
30. As an agent, I want the app to come back on the copy after a crash or a kill, so that a check of those cases still holds.

The owner takes the phone back

31. As the owner, I want to see at a glance that the app is on a copy, so that I do not record a hike there.
32. As the owner, I want to go back to my data in one tap, so that I can use my phone whenever I want.
33. As the owner, I want the app to go back by itself when I open it unplugged, so that a forgotten copy never costs me a hike.
34. As the owner, I want no agent to take the phone for ten minutes after my tap, so that the app does not restart in my hands.
35. As the owner, I want nobody to reserve while I record, so that a recording of mine is never disturbed.
36. As the owner, I want a recording I started on the copy never stopped by the automatic return, so that the rest of my hike is recorded.
37. As an interrupted agent, I want to be told the owner took the phone back, so that I start over instead of reporting a failure.
38. As the owner, I want to ask an agent for a hike left on a copy up to seven days back, so that a mistake is never final.

The public build

39. As a user of the public app, I want it to hold no copy, tag or recovery code, so that I run only what the app needs.
40. As the owner, I want a test that fails when that code can be loaded outside the build switch, so that it stays true.

## Implementation Decisions

**The reservation** (toolkit)

- One module owns the reservation and the queue of each phone, kept per serial beside the toolkit's other per-phone state. It takes its folder, its clock and its reading of live processes from outside. The walk's move lock and the start locks of the reader and the recorder stay as they are.
- Its state: the holder (code, checkout, branch, session process, time of the reservation, commands running, end of the last command), the last holder whose silence ran out, and the queue in order of arrival. Every read-then-write runs under one short exclusive lock, taken over when the process holding it is dead.
- A process is identified by its id and its start time, so an id used again by the system never passes for the holder. The session process is the one Claude Code names in the environment; with none (the owner's terminal), only the silence rule applies.
- The code goes before the command's words: `devcheck --as k7 tap 'Save'`. It tells holders apart; it is no secret.
- Each command declares in the registry what it needs: nothing (`route`, `reserve`, `queue`, `recover`), the reservation (reads, `build`, `adb`), or the reservation with the app on the copy (everything that drives the app, writes to it or moves the position). `do` and `video` need what their steps need.
- What a command gets, by the phone's state and the code it carries:

| Phone | No code | Holder's code | Code whose silence ran out | Any other code |
|---|---|---|---|---|
| free | refused: reserve first | - | accepted, the reservation goes on | refused: unknown code, reserve first |
| held | refused: reserve first | runs | refused: expired, holder named, queue command | refused: unknown code, holder named |
| taken back by the owner | refused: reserve first | refused: the owner took the phone back | refused: the owner took the phone back | refused: unknown code, reserve first |

- What `reserve` gets: the phone when it is free with nobody queued; otherwise a refusal naming the holder, the queue, the owner's ten minutes or the owner's recording, and the queue command.
- `queue` is one foreground process meant to be left in the background. Its place lives as long as it does. It prints its place, waits, reserves as `reserve` does at its turn, prints the time and the code, and ends. With the phone away, the owner's ten minutes running or the owner recording, the first in the queue keeps waiting.
- Ten minutes is one constant, for a holder's silence and for the owner's turn after a tap.
- `adb …` runs the toolkit's pinned adb with the arguments as given, and returns its exit code.

**What `reserve`, `release` and `build` do to the phone**

- `reserve` first cleans what a holder left without a release: it stops the mock position, throws the copy away, stops the reader and the recorder, and keeps the capture in that holder's evidence folder. It decides this from what the phone says, so it works after the computer restarted too. Then it makes a new copy and waits until the app says it is on it. When the copy cannot be made, the phone is freed and the cause is printed.
- `release` does the same cleaning, empties the staged files and snapshots as `cleanup` does today, then frees the phone. It frees the phone even when a cleaning step failed, and names that step: the next `reserve` cleans again. It replaces `cleanup`.
- An installed build that cannot make a copy: `reserve` gives the phone, says so and names `build`. Commands that need the copy are refused until then. `build` ends by making the copy, or keeps the one in place.

**Which side the app is on** (app)

- The app has two sides: the owner's data and the check copy. A side is the database and every stored setting together, the mark of an agent session included.
- One mark in the app's private storage says which side, read before the database opens, in a background start too. The database and the settings' storage both ask the same place. Changing sides restarts the app's JavaScript, which goes through its normal launch.
- The copy is made whole before the mark is set. A copy with no mark is unfinished, and is deleted by the next one. Going back is a single change that removes the mark and turns the copy into a kept copy.
- The app publishes in the hook folder, which adb reads without waking it: its side and since when, whether a recording is live, paused included, and when the owner last took the phone back, as a duration. The toolkit reads it before each command that needs the copy. `build` deletes it before installing, so a build that knows nothing of copies never passes for being on one.
- With no such file, whether the owner records is read from the system as `walk jump` reads it; a reading that fails refuses the reservation.

**The check hooks** (app)

- Two new hooks make the copy and go back; both answer before the restart. `state` says which side the app is on.
- Every write hook has one guard in place of the `DEVCHECK ` rule and of the rules on the owner's recording: the app is on the copy. `recover` is the one exception, and works only on the owner's side.
- The refusals of the toolkit's `tap` on delete, merge and rename dialogs go. `tap` refuses "Back to my data" instead.
- `route`, `import-gpx` and `record save` keep the name they are given. The files `stage-gpx` puts in the shared Download folder keep their prefix, which is how they are found again.

**Offline maps** (app)

- Making a copy records the ids of the maps on the phone. On the copy, deleting one of those does nothing and the trail's delete goes on. Every other map can be deleted, and is removed on the way back.
- The maps left to remove are written down before the app changes sides, and tried again at each launch until done. A test trail's map can then never pass for a map of a later trail with the same id.

**The tag and the way back** (app)

- The tag floats at the very top of every screen, above the map and the sheets, and changes no layout. It reads "Check copy" with the button "Back to my data", both labels an accessibility reader can read.
- The button goes back at once, with no confirmation, and notes the time, which ends the reservation.
- Opening the app unplugged goes back too, from the background included. "Unplugged" is read from Android by the check-hooks native module.
- One case stays on the copy: a recording started through the screen is live. It may be the owner's hike, so the app goes back once it has ended. A recording a hook started never holds it.
- A recording still live when a copy is thrown away is first stopped and saved on the copy as an activity, under the save form's default name.

**Kept copies and `recover`** (app and toolkit)

- A kept copy is deleted at the first launch seven days after it was thrown away.
- `recover` lists the activities of the kept copies that have no activity on the owner's side with the same start and end: name, distance, the copy's day. `recover <n>` adds one, with its track, its fields and its companions, linked to its trail when the owner's side still has it. It runs without a reservation, on the owner's side only, and is refused while the phone is reserved or the owner records.
- A kept copy from an older build is brought up to date before it is read. One from a newer build is refused, with its reason.

**The build switch**

- Everything above in the app is loaded through requires guarded by the literal check-hooks flag. The architecture gate holds the list of those entries, and fails on any other reference. Without the flag, the database and the settings' storage open the owner's data with no choice to make.
- The new native function sits in the check-hooks module, which T-136 takes out of the public build.

**Records**

- ADR 0004 is amended: the copy protects the owner's data, in place of the name prefix. The glossary gains "Check copy".

## Testing Decisions

A good test here states who gets the phone, or what the owner's data holds, and never how the state file
looks. The four places were agreed with the owner.

- **The reservation module** (new): on real files in a temporary folder, with a fake clock and fake processes. Every cell of the table above, the queue's order, a stopped waiter, silence, a running command, a closed session, an id used again, the owner's ten minutes. One test runs two real processes that reserve together. Prior art for real files in a temporary folder: the toolkit's staged-file and snapshot tests.
- **The check hooks**, through the dispatcher with fake cores, as the hook tests do: every write hook refused on the owner's side whatever the name, accepted on the copy; making the copy refused while a recording is live; the offline maps that are protected, removed and retried.
- **The data**, on real SQLite, as the repositories' tests do: the copy holds every table; `recover` adds one activity with its track and links and changes no other row; a copy of an older schema is brought up to date. Which side opens, an unfinished copy, the way back and the seven days are tested beside them, with fake files.
- **The architecture gate** on the build switch: its existing tests, extended to each new guarded entry.

The registry's declarations are covered by the toolkit's command-line tests: every command declares its
need, and the usage text shows the new commands.

Not in the test suite: a bundle built without the switch, searched once for the tag's text and the hooks'
names, since building one takes too long for every push.

On the phone, by an agent, in the final check: the app restarts on each side, a crash and a background
start come back on the copy, the owner's data is the same before and after, the tag works, and a session
that waited an hour or more is woken.

By the owner: opening the app unplugged while it is on the copy shows their own data, with no tag.

## Existing shape

- **The per-phone store** of the toolkit already has exclusive lock files taken over from dead processes. The reservation uses that mechanism for its own short lock, and the mechanism gains the process's start time for every lock.
- **The recorder rule** is the model for what a command declares: each registry entry says whether it starts the recorder, and the runner reads it. The need for the phone is declared and read the same way.
- **`cleanup`** is most of `release`. It is extended and renamed, not copied.
- **The `snapshot` hook** already makes a consistent copy of the database and reads every stored setting. Making the check copy uses the same two functions; `snapshot` leaves the last camera out, the copy keeps it.
- **The guarded require** of the check-hook dispatcher is the model for every new entry, and its gate is extended rather than doubled.
- **Nothing to share** for the two sides of the data and the floating tag: the app has one database opened by name and no element above every screen. The toasts come and go, and carry no button.

## Failure modes

| What happens | What is seen | How it recovers |
|---|---|---|
| The phone is unplugged at `reserve` | `phone gone`, as any command today | Plug it back, reserve again |
| The phone is unplugged while held | The command ends `phone gone`; the reservation lasts until ten minutes of silence | The same code works again if nobody reserved since |
| The phone is unplugged while agents queue | The queue says it waits for the phone | It goes on when the phone is back |
| The holder crashes | The next `reserve`, or the first in the queue, gets the phone at once | It cleans first |
| `release` fails half-way | The step that failed is named, the phone is freed | The next `reserve` cleans again |
| The computer restarts during a check | The reservation is gone, the app is still on the copy with its tag | The next `reserve` sees the copy and cleans; the tag and an unplugged opening work without the computer |
| The phone has no room for the copy | `reserve` fails with the cause, the unfinished copy is deleted, the phone is freed, the app stays on the owner's data | Free some room |
| The app dies while making the copy | No mark is set: it opens on the owner's data, and `reserve` fails | The next copy deletes the unfinished one |
| The app dies while going back | It opens on one side or the other, whole | The tag or the next `reserve` finishes it |
| The copy's database does not open | The app shows its database error screen; the toolkit's wait ends with that cause | `release`, then an unplugged opening or the next `reserve`; the way back does not need the database |
| A map cannot be removed (offline, app killed) | It stays listed for one more launch | Tried again at each launch |
| An agent's command arrives just after the owner's tap | Refused: the owner took the phone back | Reserve again, or queue |
| The installed build knows nothing of copies | `reserve` says so and names `build`; commands that drive the app are refused | `build` |
| The battery state cannot be read | Counted as plugged in: the app stays on the copy, its tag shown | The tag |
| `recover` finds a copy from a newer build | That copy is listed with its reason | Install a newer build |
| The floating tag throws while drawing | The app's root error boundary, as for any screen | An unplugged opening, or the next `reserve` |

## Out of Scope

- The rework of how `devcheck` declares its step lists: T-194, done before this.
- Taking the native check-hooks module out of the public build: T-136.
- Telling apart two sub-agents that share one code.
- Stopping an agent that calls adb directly, against the skill.
- A command for the owner to keep the phone: unplugging it or tapping the tag does it.
- A recovery page in the app's settings.
- Several phones at once, beyond keeping one reservation per phone.
- T-179, T-183 and T-185, to be read again once the prefix rule is gone.

## Further Notes

- **A worktree opened before this lands has the old toolkit**, which ignores reservations. Those branches take `master` in before their agents use the phone.
- The queue reaches the owner with the copy, in one delivery: the owner chose one piece of work over two.
- An agent's build stays on the phone after `release`, and its migrations then run on the owner's data, as they do today.
- A sub-agent was woken about 3 s after a 45 s background command ended (2026-12-19). A wait of an hour is for the final check.
