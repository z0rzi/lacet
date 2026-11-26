---
category: bug
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-11-26
blocked_by: []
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

Scan, 2026-11-26: a fold-in candidate, not yet ruled. T-109's `devcheck home` lands in the same
`keys.ts` / `commandLine.ts` / skill command table. T-112 (stale reader) is not a fold, but once
`type` reads the screen, a stale reader would make it fail where today it types blind.
