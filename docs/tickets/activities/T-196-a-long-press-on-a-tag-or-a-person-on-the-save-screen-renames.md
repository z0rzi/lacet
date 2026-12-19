---
category: enhancement
size:
triage: needs-triage
priority:
origin: owner
filed: 2026-12-19
blocked_by: [T-159]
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

Not settled:

- whether a rename onto an existing name asks to merge from the form, as the People page does;
- whether the long-press also works where the chips are to be reused: the start sheet and the sport
  sheet's edit form (T-174), an activity's edit form (T-15).
