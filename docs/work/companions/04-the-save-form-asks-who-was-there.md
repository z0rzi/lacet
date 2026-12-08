---
status: open
blocked_by: [03]
---
# 04: the save form asks who was there, as chips with "+"

**What to build:** with People on, the save form shows "Who was there": at most 10 chips, the usual
company first and in a stable order, a selected name always shown, then "+", which turns into a
text box with suggestions; Enter selects a name already there (case ignored, a name just added
included) or adds a new one selected. A new name is stored only at the save. The chips and the
ordering know nothing of companions. The spec's "The named choices module", "The save form" and
"The names' chips and the page of names" (the chips) hold the decisions.

- [ ] The chips' order is a pure function, tested first: 14 names give 10 chips, the 3 last used first, then by uses in the last 60 days, then the names unused for 60 days; ties by uses, last use, then key, the same on every call
- [ ] A name used only on the last activity, alone or with two others, is among the first three; a selected name outside the 10 is shown; a selected new name is shown
- [ ] What a typed name means is a pure function against the known names and the selection, tested first: blank means nothing, "ana" means a known "Ana", "zoé" means a "Zoé" just added, anything else a new trimmed name
- [ ] The chips component takes names, the selection, the suggestions and callbacks, draws through the chip body, and imports nothing of companions or People
- [ ] The form's state is the field values by kind, and `FieldControl` a union of input, value and change per kind; a names input finds its choices through one mapping from a named-links pair to its store, outside the registry
- [ ] On the save form, a tap toggles a chip; "+" becomes a focused text box with the known names whose key starts with the typed one; Enter on a new name adds it selected; on "ana" with "Ana" known selects it; on a name added just before in another case adds nothing; on a blank box does nothing; the box turns back into "+"
- [ ] Save passes the selected names, one per key; with People off, no chip and no names saved
- [ ] `npm run verify` is green
