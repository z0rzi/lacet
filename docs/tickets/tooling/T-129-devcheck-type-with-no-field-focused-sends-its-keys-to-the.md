---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-11-26
blocked_by: [T-112]
---
# T-129: `devcheck type` with no field focused sends its keys to the app, and a space started a recording

Seen on 2026-11-26, in a device check. A `devcheck do` list failed at its second step, so the step
that tapped the trail form's description field never ran. The next command,
`devcheck type 'A short test climb in Lyon.'`, ran on the map. It printed `typed "A short test climb
in Lyon."`, and a recording started: `recording start started` in the debug log at 14:27:29.
`state` then read `recording: recording, not an agent session`. No `record` hook would touch it, so
it was ended through the screen: pause (hold), the save screen, Discard. A field check run this way
could start the owner's GPS recording, or press any control that has focus.

Supposed, not checked: the space in the text activated "Start recording", the button that had
focus.

Where it happens: `typeText` (`tools/device-check/keys.ts`) runs `requireForeground()`, then sends
the `input text` script that `typing.ts` builds. It reads nothing first. The skill puts the burden
on the agent ("`type` returns once the text is sent, without a read, so tap a field before you
`type` into it", `.claude/skills/device-check/SKILL.md`). Neither the reader nor `screen.ts` reads a
node's `focused` or editable attribute yet.

What would fix it: `type` refuses, sending no key, unless the node with focus is an editable field.
It names that node in the refusal. The speed spec's Failure modes table
(`2026-11-14-device-check-speed-design`) gains the row; no ruling of that spec says `type` must skip
the read.

Scan, 2026-11-26: a fold-in candidate; the owner kept the two apart (triage, 2026-11-26). T-109's `devcheck home` lands in the same
`keys.ts` / `commandLine.ts` / skill command table. T-112 (stale reader) is not a fold, but once
`type` reads the screen, a stale reader would make it fail where today it types blind.

## Brief

**Summary:** `devcheck type` refuses, sending no key, unless an editable field has focus.

**Current behaviour:** `type` checks only that On Foot is in front, then sends the text with
`input text`. With no field focused the keys reach whatever control has focus. On 2026-11-26 a
space started a recording that was not an agent session.

**Desired behaviour:** before sending anything, `type` reads the screen through the reader. When
the focused node is an editable text field, it types as today. When nothing has focus, or the
focused node is not editable, it fails with no key sent, naming what has focus (its label or
class), or saying that nothing has. As a `do` step, the refusal ends the list like any failing
step. The skill's `type` line says it refuses that way.

**Key interfaces:**
- `typeText` and the `type` command (`tools/device-check/`): the new guard, after the foreground guard
- the reader's screen read: exposes each node's `focused` state and whether it is editable
- `.claude/skills/device-check/SKILL.md`: the `type` row and the "tap a field before you `type`" line

**Acceptance criteria:**
- [ ] Test-first: with no node focused, `type` fails, names that nothing has focus, and sends no key
- [ ] With a focused node that is not editable (a button), `type` fails naming it and sends no key
- [ ] With a focused editable field, `type` sends the text as today
- [ ] In a `do` list, a refused `type` ends the list with the steps after it not run
- [ ] The skill's command table and `type` guidance describe the refusal
- [ ] `npm run verify` green
- [ ] Device: `devcheck type 'a b'` on the map refuses and no recording starts; after tapping the trail form's description, it types

**Out of scope:**
- T-109's `devcheck home`
- Non-ASCII typing
