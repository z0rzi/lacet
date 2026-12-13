---
date: 2026-12-13
closes: [T-157]
---
# An activity records a rating and the weather

From T-157 (owner, the grilling of T-132, 2026-12-07 and 2026-12-08). Seams agreed with the owner
on 2026-12-13. Terms are the glossary's: **Feature**, **Field**, **Card** (detail card), **Sport**.
ADR 0005 holds: a sport is settings, never a branch. Built in the feature-folders shape
(`docs/architecture/features.md`), which landed first so this work fits it from the start.

## Problem Statement

After an outing the walker cannot say how much they liked it or what the weather was. The save form
asks effort, a description and who was there, and nothing else. Looking at a trail later, the walker
cannot see how their past outings on it went: they have to open each activity and remember.

## Solution

Two new features, each with its own switch on the Features page:

- **Rating**, on at the start. The save form shows five stars. Tapping a star sets the rating to
  that star and lights stars 1 through n. Tapping the lit star of the current rating clears it. A
  rated activity shows "4 ★" in the badge row of its card and its list row. A trail shows the
  average rating of its activities, to one decimal ("4.3 ★"), in its badge row: on its card, in the
  Trails list and in the recording card. A trail with no rated activity shows no rating.
- **Weather**, off at the start. Once it is on, the save form offers one choice among sunny,
  cloudy, rain, snow and wind, as chips like effort's. The activity then shows it as a badge.

Each value follows its feature's switch the way T-132 defined it. While a feature is off its field
is not asked and its badge is not shown, the trail's average included. A value already stored is
kept and shows again when the feature is turned back on.

## User Stories

1. As a walker, I want to rate an outing out of five stars when I save it, so that I remember how much I liked it.
2. As a walker, I want tapping the fourth star to light stars one to four, so that the rating reads at a glance.
3. As a walker, I want tapping the lit star of my current rating to clear it, so that a mistaken tap is undone without discarding the activity.
4. As a walker, I want tapping another star to change the rating to that star, so that I can correct it before saving.
5. As a walker, I want to save without rating, so that a rating is never a chore.
6. As a walker, I want a rated activity to show "4 ★" in its card's badge row, so that I see the rating with its other badges.
7. As a walker, I want the rating in the activity's list row too, so that I can scan my activities by how they went.
8. As a walker, I want an activity I did not rate to show no rating, so that "no rating" never reads as a low one.
9. As a walker, I want a trail to show the average rating of my activities on it, so that I see how I usually find it.
10. As a walker, I want that average to one decimal, so that 4 and 5 read as "4.5 ★", not as a rounded 5.
11. As a walker, I want a trail I have never rated an outing on to show no rating, so that unrated trails are not ranked as bad.
12. As a walker, I want activities without a rating left out of a trail's average, so that an unrated outing does not count as zero.
13. As a walker, I want the trail's rating in the Trails list as well as on its card, so that I can compare trails without opening them.
14. As a walker recording along a trail, I want the recording card's trail row to show the same rating, so that the trail looks the same everywhere.
15. As a walker, I want the trail's average to change once I rate a new outing on it, with no extra step, so that it is always up to date.
16. As a walker, I want Rating on from the start, so that I can rate without having to find a setting first.
17. As a walker who does not care for ratings, I want to turn Rating off on the Features page, so that the save form stops asking it and no stars show anywhere.
18. As a walker who turned Rating off then on again, I want my past ratings back, so that turning a feature off never deletes anything.
19. As a walker, I want to turn Weather on in the Features page, so that I can record the weather when I want to.
20. As a walker, I want Weather off at the start, so that the save form stays short until I ask for more.
21. As a walker with Weather on, I want five choices (sunny, cloudy, rain, snow, wind), each chip with its own icon, so that I pick it in one tap.
22. As a walker, I want the weather shown as a badge on the activity's card and list row, so that I remember the conditions.
23. As a walker, I want an activity saved without a weather to show none, so that the badge row stays clean.
24. As a walker, I want Weather turned off to hide the weather badges and keep the values, so that turning it off loses nothing.
25. As a walker, I want the save form to ask effort, rating, weather, description, then who was there, so that the quick taps come before the typing.
26. As a walker, I want the badge row to read effort, rating, weather, then the sport, in the same order on every card and row, so that each badge is always in its place.
27. As a walker, I want the Features page to list Rating and Weather next to Effort, so that the features of the save form are listed together.
28. As a walker updating the app, I want my existing activities untouched and shown as before, with no rating and no weather, so that the update loses nothing.
29. As a walker using a screen reader, I want each star to say what it sets ("4 stars") and whether it is on, so that I can rate without seeing the stars.
30. As a walker using a screen reader, I want the rating badge read as "rated 4 out of 5" and the trail's as "rated 4.3 out of 5 on average", so that "★" is never read out as a symbol.
31. As a walker on any sport, I want rating and weather asked the same way, so that a ride or a walk is rated like a hike (ADR 0005).
32. As an agent, I want rating stored as an integer from 1 to 5 or none, and weather as a stable code or none, so that the stored values never depend on a label.
33. As an agent, I want a stored rating outside 1 to 5, or a weather code the field does not know, read as none and shown as nothing, so that a bad row never breaks a card.
34. As an agent, I want writing a rating outside 1 to 5 refused, as writing an unknown effort code is, so that a bad value never reaches the database.
35. As an agent, I want both columns nullable and added without rebuilding the table, so that the migration is cheap and cannot lose rows.
36. As an agent, I want weather built exactly as effort is (a declaration, a line in the feature list, a column, a migration), so that the architecture doc's worked example holds.
37. As an agent, I want rating's stars to be a new kind of value, input and display, declared on the field types, so that the next star field needs no new code path.
38. As an agent, I want a badge to be plain data (what it says, how it is spoken, its colour), so that an enum value, a rating and a trail's average share one badge row.
39. As an agent, I want a trail's badges computed by one registry function beside the activity's, so that what a trail shows of its activities' fields has one home and one test.
40. As an agent, I want the tap rule (a tap on the chosen value clears it, a tap on another chooses it) as one pure function generic over the value, so that T-167 can reuse it for the chips.
41. As an agent, I want the derived field types to carry `rating` as a number or none and `weather` as its five codes or none, so that a misspelt code or a string rating is a type error.
42. As an agent running a device check, I want the existing check hooks to keep working, so that existing check plans run unchanged.

## Implementation Decisions

### Weather: the shape effort already has

- A feature folder `weather` with its declaration alone, built as effort's is and as the
  architecture doc's worked example shows: its codes `sunny`, `cloudy`, `rain`, `snow`, `wind` in
  that order, an enum field with a label per value ("Sunny", "Cloudy", "Rain", "Snow", "Wind"), an
  icon per value on its chip (the weather glyphs of the icon set the enum field already takes), and
  a colour per value taken from the theme's existing roles. No new theme role for weather.
- Feature `weather`, named "Weather", with a switch, off at the start. One column field `weather`,
  stored in a nullable text column `weather` on activities, value kind enum over its codes, input
  the enum chips, display the enum badge.
- No temperature.

### Rating: a new kind, stars

- **A new column type, integer.** The field types' column types gain `integer`, read as a number.
  Its name is the SQL type, as `text` is, so the migration test's check (each column field has a
  nullable column of its declared type) holds rating without a change.
- **A new kind, `stars`, at every place where a field declares a kind.** The value kind `stars`
  carries its star count: a stored integer from 1 to that count, anything else (0, 6, a
  fraction, text) read as none. The input kind `stars` is the row of stars on the save form. The
  display kind `stars` is a badge reading the rating then "★".
- Feature `rating`, named "Rating", with a switch, on at the start, icon a star. One column field
  `rating`, label "Rating", stored in a nullable integer column `rating` on activities, value
  `stars` with a count of 5, input `stars`, display `stars`.
- **Reading and writing** go through the registry's existing functions. Reading a stars value
  checks the range. Writing refuses a value outside it, as it refuses an unknown enum code. The
  save form's entered value for a stars field is the number or none.
- **The derived types** give `rating` as `number | null` on an activity's field values, and its
  column as `number | null` on the row. The save form's control takes each kind's own value type
  with no cast: the enum and text kinds a string, the stars kind a number.
- **The stars input** is a shared component, as the enum selector is: five stars in a row, stars 1
  to n lit for a rating of n. A star is an icon-only control and carries an accessibility label
  ("4 stars") and its selected state. Lit stars take a new theme role, `rating`, in both palettes,
  and that role also colours the rating badges.
- **The tap rule** is a pure function, generic over the value, in a module that loads no
  component: a tap on the chosen value gives none, a tap on any other value gives that value. The
  stars input is its first user. T-167 reuses it for the optional chips.

### A badge is data

- Rating is the first badge that is not an enum value, so the badge rows stop taking enum values.
  A **badge** is plain data: a key, the text it shows, the text a screen reader speaks, and its
  colour as a function of the theme's colours. The card's badge row and the list row's summary draw
  badges, and the enum badge component becomes the badge component.
- **An enum value becomes a badge through one helper**: its field's label, spoken the same way, in
  its field's colour. The sport, difficulty, effort and weather badges go through it, so what the
  walker sees of them does not change.
- **A rating's badge**: "4 ★", spoken "rated 4 out of 5". **A trail's average badge**: "4.3 ★",
  spoken "rated 4.3 out of 5 on average". Both are built by one helper per display kind, in the
  `rating` colour.
- What an activity shows (the registry's existing function) gives badges. Its tests read a badge
  by its text.

### A trail's rating

- **What a trail shows** is a registry function beside what an activity shows. It takes the field
  values of a trail's family (its linked activities, as the family helper already groups them) and
  the switches, and gives the trail's badges. It goes through the fields that are on, by display
  kind and never by code. A `stars` field gives the average of the family's values that are not
  none, rounded half up to one decimal and always shown with that decimal ("4.0 ★"). It gives
  nothing when no member has a value. Other kinds give nothing on a trail.
- **Never stored.** It is computed from the activities store whenever the trail is drawn, so a new
  rating on a family member shows at once.
- **Where it shows:** the trail card's badge row, after difficulty and the sport, and the trail's
  summary row, after difficulty. The summary row is what the Trails list, the overview's cluster
  list and the recording card draw. One hook reads the trail's family values from the activities
  store and the switches from the preferences store, and both places use it. The summary row stays
  a drop-in: its callers pass nothing new.

### Order

- The feature list becomes time, distance, pace, elevation, ahead, effort, rating, weather,
  description, people. The save form therefore asks effort, rating, weather, description, then who
  was there, and an activity's badges read effort, rating, weather, then the sport.

### Storage

- Two nullable columns on activities, `rating` integer and `weather` text, in the schema.
  Each comes from a migration generated by the project's database script, which only adds columns
  and never rebuilds the table.
- The persisted feature switches gain nothing: a feature absent from them takes its default, so
  Rating is on and Weather off after the update.

### What does not change

- The check hooks: same commands, same arguments. `record save` gains no `--rating` or `--weather`:
  staging any column field through the hook is T-179's subject.
- No new `any`, `as any` or `@ts-ignore`. The registry's existing casts keep their one-line reason.

### Documentation

- `docs/architecture/features.md`: the touch-list row for a new kind names the badge helper per
  display kind and what a trail shows. The worked example's code still matches the weather
  declaration.

## Testing Decisions

A good test states behaviour through the registry's public functions and the pure tap rule:
what is stored and read, what a save form asks and gives, what an activity and a trail show. None
asserts which file holds what.

- **The registry, stored values** (prior art: the stored-fields test). The registry holds rating
  (an integer column) and weather (a text column) after effort. Reading gives `rating` 1 to 5 as
  stored, and reads 0, 6, 2.5 and a string as none. Reading gives `weather` one of its codes, and
  reads `''`, `'Sunny'`, `'hail'` and `'__proto__'` as none. Writing refuses a rating of 0, 6 or
  2.5 and an unknown weather code, and accepts every valid value and none.
- **The registry, asked and shown** (prior art: the fields test). With the default switches the
  fields asked are effort, rating, description, people. With Weather on, weather comes after
  rating. With Rating off, rating is gone. The save form's values for an untouched rating and
  weather are none. An activity rated 4 shows the badge "4 ★", spoken "rated 4 out of 5". An
  unrated one shows no rating badge. A weather badge shows its label. An unknown weather code shows
  none. With Rating or Weather off, its badge is gone and the others stay. The badges keep their
  order: effort, rating, weather.
- **What a trail shows** (the same file). A family rated 4 and 5 shows "4.5 ★". A family rated
  4, none and 5 shows "4.5 ★", the none left out. A family rated 4, 4, 4, 5
  shows "4.3 ★" (half up). A family all rated 4 shows "4.0 ★". A family with no rating, and an
  empty family, show no badge. With Rating off, nothing shows. A stored rating out of range is
  left out of the average.
- **The tap rule** (a new pure test). With no rating, a tap on star 4 gives 4. With rating 4, a tap
  on 4 gives none and a tap on 2 gives 2. The same holds for string values, so T-167 can reuse it.
- **The feature list** (prior art: the features test). It lists rating and weather after effort.
  Rating starts on and Weather off, both have a switch, and both show it.
- **The migration replay** (existing). Every fixture activity comes through with `rating` and
  `weather` null: the "added by later migrations" columns grow by two. The per-field column-type
  test covers rating as integer and weather as text. The schema-against-migrations test stays
  green.
- **Existing tests stay green unchanged** except for the lists that name the fields and features,
  and the badge reader helper of the fields test. That covers the repository, mapping, check-hook
  and device-check tool tests.
- `npm run verify` green.

**Checks only the user can do** (in the work's final check on the phone, and by eye):

- The stars light and clear as the tap rule says, at a size and a spacing that read as stars.
  This confirms the stars input.
- A rating and a weather given on the save form show on the saved activity's card and its list
  row. This confirms storage and display end to end.
- After two outings along the same trail rated 4 and 5, the trail's card, its Trails list row and
  the recording card's trail row show "4.5 ★". This confirms what a trail shows and the hook.
- Weather is absent from the save form until turned on in Settings → Features, then offers the
  five values. Rating, turned off, disappears from the form, the cards and the trail.
- By eye: the weather chips' icons and colours, and the `rating` colour, in light and dark themes.
- Activities saved before the update show as before, with no rating and no weather.

## Existing shape

- **Weather has the same shape as effort**: an optional enum column field asked with the chips and
  shown as a badge. Everything is reused (the enum field, the selector, the badge display, the
  registry's enum reading and writing). It is the architecture doc's worked example, and nothing
  new is extracted.
- **Rating's input has no existing shape to reuse.** The enum selector picks one value among
  exclusive chips, while stars are ordinal and cumulative (a rating of n lights 1 to n). The stars
  input is a new shared component, and the one thing it shares with the chips is extracted: the
  tap rule, generic, which T-167 reuses.
- **The badge is the second instance of a shape.** Every badge so far was an enum value, and
  rating's "4 ★" is the first that is not. The badge is extracted as data, and the enum badge
  becomes one producer of it, so the rows do not grow a second, parallel badge list.
- **What a trail shows mirrors what an activity shows**: the same walk over the fields that are
  on, by display kind. It reuses the family grouping (the trail card's family list, the completed
  count) to find a trail's activities.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| A stored rating outside 1 to 5 or not an integer | Reads as none: no badge, left out of its trail's average | Edit the activity once T-15 lands; nothing breaks meanwhile |
| A stored weather code the field does not know | Reads as none: no badge | Same |
| A rating outside 1 to 5 reaching the write | Refused before the database; the save form's existing "Could not save activity" alert, and the form stays open | Save again; the form never produces it |
| Rating or Weather turned off | Not asked; its badges, the trail's average included, gone; stored values kept | Turn it back on: everything shows again |
| A trail whose activities are all unrated, or a trail with no activity | No rating badge | — |
| The migration fails on launch | The existing migration failure path, as for every migration | As today |
| Save cancelled or discarded with a rating and weather picked | Nothing stored, as for the other fields | — |
| Weather picked by mistake on the save form | It cannot be cleared until T-167 lands (the chips have no deselect), only changed | T-167; or discard |
| Offline or no network | Nothing changes: everything is local | — |
| A render-time throw in a badge row or the stars | The card's existing error boundary | As today |

## Out of Scope

- Filtering or sorting by rating: T-134.
- A rating given to a trail directly.
- A temperature, or weather fetched from a service.
- Clearing an enum chip on a second tap: T-167. This work only provides the shared rule.
- Staging a rating or a weather through the `record save` check hook: T-179's generic gap.
- Editing a saved activity's rating or weather: T-15.
- Showing effort or weather aggregated on a trail.

## Further Notes

- Weather has no aggregate on a trail: a mode of five codes over a few outings says little. What a
  trail shows ignores display kinds other than stars, so adding one later is one case there.
- The badge's spoken text is new. Enum badges speak their label, which is what a screen reader read
  from them before.
