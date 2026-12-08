---
status: open
blocked_by: []
---
# 01: the chip body is shared, and the activities' republish says what it does

**What to build:** nothing changes to the eye. Two prefactors make the rest of the work a matter of
adding, not reshaping: the look of a chip (border, fill when selected, label, pressable) is drawn
by one shared chip body that `EnumChip` uses, ready for the names' chips; and the activities store's
`publishTrailDeleted` is renamed for what it does, a republish after a change made elsewhere, the
trails store still calling it. The spec's "Existing shape" holds the decisions.

- [ ] A chip body draws a chip from a label, an optional icon, a colour, a selected state and a press, with its accessibility label and selected state; `EnumChip` renders through it and its look is unchanged
- [ ] The existing tests of the effort and sport chips pass unchanged
- [ ] The activities store's republish has a name that does not name trails, and the trails store's delete calls it
- [ ] `npm run verify` is green
