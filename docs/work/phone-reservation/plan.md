# Plan: phone-reservation

The spec is `spec.md`. **T-194 lands first**: it reworks how `devcheck` declares its commands, which Tasks
01, 03 and 07 build on.

| Task | Title | Blocked by |
| --- | --- | --- |
| 01 | an agent reserves the phone, passes its code, and gives it back | - |
| 02 | a refused agent waits its turn in a queue | 01 |
| 03 | a raw adb command goes through the toolkit | 01 |
| 04 | one place says which data the app opens | - |
| 05 | the app works on a check copy, and goes back | 04 |
| 06 | the owner's offline maps outlive a check | 05 |
| 07 | reserving puts the app on a copy, releasing takes it back | 01, 05 |
| 08 | agents change anything on the copy, nothing off it | 06, 07 |
| 09 | the owner takes the phone back | 02, 07 |
| 10 | a hike left on a copy comes back | 07 |
| 11 | the docs tell the new way, and a public build holds none of it | 03, 08, 09, 10 |
| 12 | the branch holds what master holds | all before it |
| 13 | the phone shows it (final check) | all |

## User checks

- **Unplugged, your own data.** At hand: your phone, with an agent's reservation running. Unplug it, leave
  the app, then open it. You see your own trails and activities, and no "Check copy" tag.
- **Unplugged during a faked walk.** Same phone, with an agent's `walk to` or `walk jump` just sent. Unplug it
  and open the app. You are on your own data, and the map shows where you really are, not the faked place.
- **The tag's look.** At hand: your phone, with the app on the copy. Look at the map and a list: the tag is
  easy to notice and hides nothing you need.
- **The tap.** Same moment: tap "Back to my data". The app restarts on your data quickly enough to feel like
  one gesture.

## Why this cut

- **Two lines that meet at 07.** 01 to 03 change the toolkit alone, 04 to 06 the app alone, so two workers
  can start at once.
- **04 is a prefactor.** Giving the database and the settings one place to ask makes the copy a second answer
  to a question already asked, and keeps the risk to existing data in a Task with no other change.
- **08 comes after 06 and 07.** The prefix rule is today's protection of the owner's data. It goes only once
  the copy is in use and the offline maps, which the copy does not hold, are protected.
- **06 and 10 are apart from 05** because each has its own way to lose data: a shared map store, and a write
  to the owner's side.
- **The risk is in 05**: restarting the app's JavaScript in place, with the database changing under it. Jest
  cannot show that, and device work belongs to the final check, so a defect there is found late. 05 keeps the
  change of side to one step and goes through the app's normal launch for that reason.
- **The docs wait for 11**, since they describe the whole.
