---
status: open
blocked_by: []
---
# 02: a badge is data, enum values one producer of it

**What to build:** the prefactor that lets a badge row hold a badge that is not an enum value. A badge is plain data: a key, the text it shows, the text a screen reader speaks, and its colour as a function of the theme's colours. The card's badge row and the list row's summary take badges, the enum badge component becomes the badge component, and one helper turns an enum value into a badge (its field's label, spoken the same, in its field's colour). What an activity shows gives badges. Every current badge (sport, difficulty, effort) goes through the helper, so nothing the walker sees changes.

- [ ] The card's badge row and the entity summary take badges, not enum values; no badge row reads an enum value directly
- [ ] One helper turns an enum value into a badge; the sport, difficulty and effort badges on the activity card, the activity list row, the trail card and the trail summary row are built with it
- [ ] What an activity shows gives badges; its tests read a badge by its text and spoken text, and every behaviour they held is kept
- [ ] An enum value's badge shows and speaks its field's label, in its field's colour for the value (tested)
- [ ] No enum badge component remains beside the badge component; the unused-exports gate is green
- [ ] `npm run verify` is green
