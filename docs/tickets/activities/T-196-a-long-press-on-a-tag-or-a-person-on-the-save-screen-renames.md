---
category: enhancement
size: S
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-12-19
blocked_by: []
---
# T-196: a long-press on a tag or a person on the save screen renames it

Wanted (owner, 2026-12-19): on the save form, a long-press on a tag's or a companion's chip renames
it there, without leaving the form. Today a companion is renamed only from Settings → Features →
People, out of reach while an activity is being saved.

**Order** (owner, 2026-12-19, scan): it waits for T-159, which brings tags on the same chips, then
does companions and tags together.

What the code shows, 2026-12-19:

- The chips are `NameChips` (`src/namedChoices/NameChips.tsx`), filled by `NamesInput`
  (`src/activities/NamesInput.tsx`). They take a tap only: `ChipBody` has no long-press, and nothing
  in `src/` or `app/` uses one.
- The rename exists: `RenameSheet`, and `NameActions`, which asks to merge when another name holds
  the new one and confirms with a toast. `NameActions` ties it to the ⋮ menu of the People page, so
  the rename and its merge question would be shared, not copied.
- The form holds the selection as names, not ids (`entered` in `ActivityForm`), and the save inserts
  a name that has no row. A selected name renamed or merged mid-form must change in the selection
  too, or the save brings the old name back as a new companion.
- A name just added with "+" has no row until the save: renaming it can only change the selection.

**Triage, 2026-12-20.** The wait is over: tags landed (T-159), on the same chips. The owner ruled that a rename
onto an existing name asks to merge, as the People page does, and that it works wherever these chips are used,
for people and tags together.

## Brief

**Summary:** a long-press on a person's or a tag's chip renames it in place, everywhere these chips are shown.

**Current behaviour:** the chips of the save form take a tap only. A name is renamed from its page in Settings,
out of reach while an activity is being saved.

**Desired behaviour:**
- A long-press on a chip opens the rename sheet on that name. A tap still selects or deselects it.
- A stored name is renamed at once, in every activity that carries it, as from Settings. Leaving the form
  without saving does not undo it.
- A new name that another name holds asks to merge, with the question, the toasts and the failures of the names
  page.
- A selected name stays selected under its new name. Merged, the name it went into is selected, once. The save
  never brings the old name back.
- A name just added with "+" is not stored yet: its rename changes the selection only. Renamed to a name already
  known, it becomes that name, with no merge question since there is nothing to merge.
- A failed rename or merge leaves the chip and the selection as they were.
- The rest of the form keeps what was typed in it.
- A screen reader is offered the rename as an action of the chip.

**Key interfaces:**
- `NameChips` and `ChipBody`: the long-press and its accessibility action
- `NameActions`: its rename and merge are shared with the chips, not copied; the ⋮ menu stays the page's
- `NamesInput`: carries a rename or a merge into the form's selection

**Acceptance criteria:**
- [ ] Test-first: a selected stored name renamed from its chip is selected under its new name, and the activity saved holds the new name only
- [ ] Merged into a name already selected, the selection holds that name once
- [ ] A name not stored yet is renamed in the selection, and nothing is written before the save
- [ ] A rename that fails shows the names page's message and changes nothing
- [ ] A tap selects and deselects as before, and the names page behaves as before
- [ ] It works for people and for tags
- [ ] `npm run verify` green
- [ ] Device: on the save form, a long-press on a `DEVCHECK` companion's chip renames it, and the People page shows the new name

**Out of scope:**
- Deleting a name from a chip
- The start sheet's chips (T-174) and an activity's edit form (T-15), which get it by using the same chips
