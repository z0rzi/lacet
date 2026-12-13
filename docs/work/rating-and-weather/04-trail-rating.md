---
status: open
blocked_by: [03]
---
# 04: a trail shows the average rating of its activities

**What to build:** a trail's rating, computed and never stored. A registry function beside what an activity shows gives a trail's badges from its family's field values (its linked activities, grouped by the existing family helper) and the switches. It goes through the fields that are on, by display kind and never by code: a `stars` field gives the average of the family's values that are not none, rounded half up to one decimal and always shown with that decimal ("4.3 ★", "4.0 ★"), spoken "rated 4.3 out of 5 on average". It gives nothing with no value. One hook reads a trail's family values from the activities store and the switches from the preferences store. The trail card puts the badge after difficulty and the sport. The trail summary row puts it after difficulty, which covers the Trails list, the overview's cluster list and the recording card, and its callers pass nothing new.

- [ ] A family rated 4 and 5 shows "4.5 ★"; 4, none and 5 shows "4.5 ★"; 4, 4, 4, 5 shows "4.3 ★"; all 4 shows "4.0 ★" (tested)
- [ ] A family with no rating, and an empty family, show no badge; with Rating off, nothing shows; a stored rating out of range is left out of the average (tested)
- [ ] The trail's badge is spoken "rated 4.3 out of 5 on average" (tested)
- [ ] What a trail shows reads no field or feature code literal: it goes by display kind
- [ ] The trail card's badge row and the trail summary row show the badge through one hook; no caller of the summary row passes anything new
- [ ] The features architecture doc's touch list for a new kind names the badge helper per display kind and what a trail shows
- [ ] `npm run verify` is green
