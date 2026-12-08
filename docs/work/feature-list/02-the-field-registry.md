---
status: open
blocked_by: []
---
# 02: the save form, the card and the list row read an activity's fields from a registry

**What to build:** one ordered registry of the activity's fields, holding effort and description,
and the three places that name them one by one today reading it instead. To the walker one word
changes: the free text is labelled "Description". Effort stays required and nothing can be turned
off yet; those are Tasks 03 and 04. The spec's "The field registry" and "Existing shape" hold the
decisions. A field does not name its feature here: Task 04 brings the feature list and that link.

- [ ] The registry is one module holding two entries in order, effort then description, each with a stable code, the activity column that stores it and its type, its label, its input kind and how its value shows
- [ ] The save form renders its fields from the registry in the registry's order, through the selector the sport's chips use for an enum field
- [ ] The save form labels the free text "Description"; the column and the activity's property keep the name `comments`
- [ ] One pure function gives what an activity shows (its badges, its description); the activity's card and its list row render from it and neither names effort itself
- [ ] A stored effort code that is not one of the field's reads as no value: the mapping does not throw and the row and card show no effort badge
- [ ] A value that is not one of the field's codes is refused where an activity is mapped to its row
- [ ] The list row's summary and the card's summary row render with the badges they are given, none included; a trail's row and card are unchanged
- [ ] The registry imports nothing of the database engine and the `seams` gate stays green
- [ ] With the defaults, the save form, the activity's card and the Activities list show what they showed before, the label aside
- [ ] `npm run verify` is green
