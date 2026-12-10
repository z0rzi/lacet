---
category: enhancement
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-02
from: activity-sport
blocked_by: []
---
# T-146: the device-check toolkit cannot clear a text field nor stage a GPX for the picker

Seen in the activity-sport final check (2026-12-02), which left two claims to hooks or to the owner:

- **No way to clear or replace a text field.** `type` appends, or replaces a word selected by a
  long press; the Select-all toolbar is invisible to the reader. The save form now opens on a
  default name ("Hike along <trail>") that never starts with `DEVCHECK `, so a recording started
  with ▶ cannot be saved through the form without creating an item `cleanup` does not remove.
  Reproduce: ▶, let the countdown start, end to the save form, try to make the name start with
  `DEVCHECK `.
- **No way to stage a GPX the system picker sees.** Importing through Trails → import needs a file
  in shared storage, and the skill names no sanctioned way to put one there, so the trail form's
  import path is reachable only through the `import-gpx` hook.

**Triage, 2026-12-07.** Both claims confirmed against the toolkit: `typeText` only appends
(`input text` into the focused field, after `refuseWithoutField`), no command deletes text, and
the only way a GPX enters the app is the `import-gpx` hook, which pushes into the hook folder,
not into shared storage. No other Ticket asks for either.

**Folded in, 2026-12-10: T-168** (feature-list's final check, 2026-12-08). Without `clear`, a check
could not blank the save form's name to observe the "A name is needed." hint under a disabled Save,
and a form save with a description linked to a trail had to be checked on the owner's own data,
read only.

## Brief

**Summary:** the device-check toolkit can empty the focused text field, and can stage a
`DEVCHECK` GPX where the system file picker shows it.

**Current behaviour:** `type` appends to the focused field; the save form's default name ("Hike
along <trail>") cannot be replaced, so a recording ended through the form is saved under a
name `cleanup` does not remove. A trail can be imported only through the `import-gpx` hook,
never through Trails → import and the system picker.

**Desired behaviour:**
- A `clear` command empties the field that has the focus, refused with no key sent when no
  text field has it (the same refusal as `type`). `clear` then `type "DEVCHECK …"` gives a
  field holding exactly that text.
- A `stage-gpx <file>` command copies a GPX whose title starts with `DEVCHECK ` into the
  phone's shared Download folder, under a name starting `DEVCHECK`, so that the system picker
  lists it at once. A file whose title lacks the prefix is refused.
- `cleanup` deletes every staged `DEVCHECK` file from shared storage beside the `DEVCHECK`
  items it removes today, and names any it could not delete. No other file of shared storage
  is touched.
- The device-check skill's command table documents both commands and the save-form and
  picker-import paths they open.

**Key interfaces:**
- `typeText` / `typingScript`: the field-focus refusal is shared with the new `clear`
- The command table of `commandLine` (`parseCommand`, `USAGE`): two new entries

**Acceptance criteria:**
- [ ] `clear` with no text field focused is refused with the same message as `type`, no key sent (unit-tested)
- [ ] `stage-gpx` refuses a GPX whose title does not start with `DEVCHECK ` (unit-tested)
- [ ] The staged file's path is under the shared Download folder and its name starts with `DEVCHECK` (unit-tested)
- [ ] `cleanup` lists the staged files among what it removes (unit-tested on its plan)
- [ ] The device-check skill's command table holds `clear` and `stage-gpx`
- [ ] **User:** on the phone, `clear` then `type "DEVCHECK x"` in the save form's name field leaves exactly `DEVCHECK x`; a staged GPX shows in Trails → import's picker; `cleanup` removes it

**Out of scope:**
- Any change to the app's save form or its default name
- The `import-gpx` hook, which stays as it is
