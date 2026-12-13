---
category: enhancement
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-13
from: docs/specs-archives/2026-12-11-feature-folders.md
blocked_by: []
---
# T-179: a device check cannot stage an activity with a description

From the retrospective of feature-folders (squashed `00cef5d`). Its final check (2026-12-11) had to
verify "the activity shows effort, the description and the companions" after the update on an
activity saved before it. `devcheck record save <name>` (the `record-save` check hook) takes
`--effort`, `--sport` and `--with <name>`, the save form's other fields, but no description. So the
check could not stage a `DEVCHECK` activity with one, and verified the claim on one of the owner's
real activities, read only. The same gap was met in feature-list's final check (2026-12-08, T-168).

Checked against the code, 2026-12-13: `saveArguments` in `src/checkHooks/hooks.ts` accepts `name`,
`effort`, `sport` and `people` and refuses any other argument; the hook builds its field values with
`readFieldValues({ effort }, { people })`. The description is a column field (code `description`,
column `comments`) of the `description` feature, `src/features/description/description.ts`.

Not the same as T-146: its `clear` command opens the save form to a `DEVCHECK` name, after which a
description can be typed through the form. That checks the form; this stages the data without it,
as `--effort` and `--with` already do, and needs no typing (T-172 shows the keyboard path is
fragile). Both add an entry to the toolkit's command table; neither waits on the other.

## Brief

**Summary:** `devcheck record save` can give the activity a description, written as the save form
writes it.

**Current behaviour:** `record save <name> [--effort …] [--sport …] [--with <name>]…` saves the agent
session with no description, and the `record-save` hook refuses a description argument.

**Desired behaviour:**
- `record save <name> … [--description '<text>']`: the saved activity carries that text as its
  description, stored where the save form stores it, so the activity's card and list show it as
  they show one typed in the form.
- No `--description`: no description, as today.
- An empty or non-string description is refused by the hook with a message, nothing saved.
- The usage line and the device-check skill's command table name the option.

**Key interfaces:**
- `saveArguments` / `SaveArguments` of the `record-save` hook: a description argument
- `readFieldValues`: the hook passes the description through it, as it does the effort
- `parseCommand` and `USAGE` of the toolkit's command line: the `--description` option, sent to
  the hook

**Acceptance criteria:**
- [ ] Test-first on the hook: with a description, the saved field values hold it under the description field; without one, none; a non-string or empty one is refused and nothing is saved
- [ ] Test on the command line: `record save x --description 'a b'` sends the description to `record-save`; the usage line shows the option
- [ ] The device-check skill's command table lists `--description`
- [ ] `npm run verify` green
- [ ] Device: `record start`, `record pause`, `record save desc --description 'DEVCHECK text'`; the activity `DEVCHECK desc`'s card shows the text as its description

**Out of scope:**
- Clearing or typing into the save form (T-146)
- Any change to the save form or the description feature
