---
status: open
blocked_by: [04]
---
# 05: a trail's list of activities shows each activity's description

**What to build:** on a trail's card, and on the card of an activity linked to a trail, each row of
the family list shows the activity's description under its name, cut to two lines. A tap on it
opens the activity, as a tap on the row does. The Activities list is unchanged. The spec's "Showing
an activity" holds the decisions.

- [ ] An activity's summary carries its description, read with the other summary columns and never with the geometry
- [ ] A family list row shows the description under the name, limited to two lines, inside the row's pressable area
- [ ] An activity with no description shows a row as before
- [ ] With the Description feature off, no family list row shows a description
- [ ] A row of the Activities list shows no description
- [ ] `npm run verify` is green
