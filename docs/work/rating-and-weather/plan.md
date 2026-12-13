# Plan: rating-and-weather

Spec: `spec.md` (closes T-157).

## Tasks

1. **01** weather, a feature off at the start, asked with chips and shown as a badge. Blocked by nothing.
2. **02** a badge is data, enum values one producer of it. Blocked by nothing.
3. **03** rating, five stars on the save form, shown as "4 ★". Blocked by 01, 02.
4. **04** a trail shows the average rating of its activities. Blocked by 03.
5. **05** final check on the phone (`final_check: true`). Blocked by 01 to 04.

## Why this cut

- **01 first because it reuses existing kinds**: it is the architecture doc's worked example and
  needs no new kind, so it proves the feature-folders shape end to end before anything new is added.
- **02 is the prefactor.** Every badge row takes enum values today, and rating's "4 ★" is the first
  badge that is not one. Making the badge plain data first means 03 adds one badge producer,
  instead of growing a second badge list beside the first. Nothing the walker sees changes, so it
  lands alone and can run in parallel with 01.
- **03 waits on 01** as well as 02. Both add a migration to the same table, and two migrations
  generated on parallel branches collide in the migration journal and snapshot. Both also insert a
  line after effort in the feature list. Running them in sequence keeps one generated migration
  per column.
- **04 is kept apart** because it is the only part that reads across activities (the family, a
  store hook) and touches the trail screens, including the recording card.
- **No device work before 05**, per the project's final-check rule. 05 starts on the old build, so
  "nothing changed for old data" can fail.

## User checks

Before updating, on the build installed now:

- Note the counts of activities and trails; screenshot one activity's card and list row (with an effort), one trail's card and its Trails list row.

After the update (the final check, Task 05):

- Old activity and trail look as on the screenshots, with no rating and no weather; the counts match.
- Save form: tap star 4 → four lit; tap again → none lit. Save rated 4 → the card and list row show "4 ★".
- Settings → Features: Weather off → not on the save form; turn on → five chips with icons; the picked one shows as a badge on the card and list row.
- Rating off → no stars on the form, no rating on cards or trails; back on → the ratings return.
- Two outings along one trail rated 4 and 5 → the trail's card, its Trails list row and the recording card's trail row show "4.5 ★".
- By eye, light and dark themes: the stars' size, spacing and tap feel; the weather icons and colours; the rating colour.
