---
status: open
blocked_by: [02]
---
# 03: People is a feature, and the card and the rows show who was there

**What to build:** People appears on the Features page with its switch, on at the start. A saved
activity's card shows a "Who was there" component, its own label and a people icon, after the
description; its row in every list reads "with Ana, Ben +2". Turning People off hides both, live,
and keeps what is stored. The spec's "The People feature" (its entry), "The field registry" (its
presentation part) and "Showing an activity" hold the decisions.

- [ ] People is in the feature list after Description, with a switch, on at the start, its output the `people` field, and it declares a page
- [ ] The presentation part ties each input and display kind to its storage, so a names display on a column field does not type-check; `people` has a `names` input and a `names` display
- [ ] `activityShows` takes the activity's field values and gives the names and the "with" line: none, "with Ana", "with Ana, Ben", "with Ana, Ben +1"; nothing with People off
- [ ] The card's "Who was there" component lists the names after the description, with its own label and icon; none with no name or People off
- [ ] The "with" line is one more summary line on the activity's row in the Activities list, the lists over the map and a trail's family list; none with no name or People off
- [ ] `npm run verify` is green
