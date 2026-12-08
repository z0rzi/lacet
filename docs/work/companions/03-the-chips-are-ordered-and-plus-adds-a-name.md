---
status: open
blocked_by: [02]
---
# 03: the chips put the usual company first, and "+" adds a name

**What to build:** the save form's chips show at most 10 names, the 3 used most recently first,
then the most used over the last 60 days, and a selected name always; a "+" chip turns into a text
box with the known names suggested, and Enter selects an existing name (case ignored) or adds a new
one selected. A new name is stored only at the save. The chips and the ordering know nothing of
companions, for T-159. The spec's "The named choices module", "The save form" and "The names' chips
and the page of names" hold the decisions.

- [ ] The ordering of the chips is a pure function of the named choices module, tested first: with 14 names, 10 chips, the 3 last used first, then by uses over 60 days, ties to the most recent; a use older than 60 days does not count
- [ ] A name used only once, on the last activity, is among the first three; a selected name outside the 10 is shown; a selected new name is shown
- [ ] What a typed name means is a pure function, tested first: blank means nothing, a known key means the existing spelling, anything else a new trimmed name
- [ ] The chips component takes names, the selection, the suggestions and callbacks, and imports nothing of companions or People
- [ ] On the save form "+" becomes a focused text box with suggestions; Enter on a new name adds it selected; Enter on "ana" with "Ana" known selects "Ana"; Enter on a blank box does nothing; the box turns back into "+"
- [ ] A form discarded after adding a name stores no companion; a form saved stores it once
- [ ] `npm run verify` is green
