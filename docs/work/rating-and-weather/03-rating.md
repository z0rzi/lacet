---
status: open
blocked_by: [01, 02]
---
# 03: rating, five stars on the save form, shown as "4 ★"

**What to build:** the Rating feature, on at the start, through a new kind. The field types gain the column type `integer` (read as a number) and a `stars` kind for value (an integer from 1 to its count, anything else read as none), input and display. A folder holds rating's declaration: one column field `rating`, value `stars` with a count of 5, stored in a nullable integer column `rating` on activities. A generated migration adds the column with no table rebuild. The feature goes in the list right after effort. The save form shows a shared stars input there: stars 1 to n lit for a rating of n, and each star an icon-only control with an accessibility label ("4 stars") and its selected state. A tap follows a pure tap rule, generic over the value: a tap on the chosen value gives none, any other gives that value. A rated activity's card and list row show the badge "4 ★", spoken "rated 4 out of 5", in a new theme role `rating`, in both palettes, which also lights the stars.

- [ ] The tap rule: no rating, tap 4 → 4; rating 4, tap 4 → none; rating 4, tap 2 → 2; the same holds for string values (tested)
- [ ] The feature list reads time, distance, pace, elevation, ahead, effort, rating, weather, description, people; Rating has a switch, starts on, and shows its switch
- [ ] With the default switches the save form's fields are effort, rating, description, people; with Rating off, rating is gone; with Weather on, weather follows rating
- [ ] Reading gives a stored 1 to 5 as itself and 0, 6, 2.5 and a string as none; writing refuses 0, 6 and 2.5 and accepts 1 to 5 and none (tested)
- [ ] An activity rated 4 shows a badge "4 ★" spoken "rated 4 out of 5", between the effort and weather badges; an unrated one shows no rating badge; with Rating off, no rating badge and the others kept (tested)
- [ ] The derived types give `rating` as a number or none on an activity's field values and its row; the save form's control takes each kind's own value type with no cast
- [ ] The migration adds the column with an ALTER; the migration replay test passes with every fixture activity reading `rating` null, and the per-field column test covers it as integer
- [ ] The `rating` theme role exists in the light and the dark palette, and colours the lit stars and the rating badge
- [ ] Each star carries an accessibility label and its selected state
- [ ] `npm run verify` is green
