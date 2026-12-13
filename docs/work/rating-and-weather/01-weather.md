---
status: open
blocked_by: []
---
# 01: weather, a feature off at the start, asked with chips and shown as a badge

**What to build:** the Weather feature as the architecture doc's worked example lays it out. A folder holding its declaration: the codes sunny, cloudy, rain, snow, wind, an enum field with a label, a chip icon and a colour (from existing theme roles) per value, the feature off at the start with a switch, one column field `weather` asked with the chips and shown as an enum badge. Its line in the feature list goes right after effort. A nullable text column `weather` on activities, from a generated migration that only adds the column. With Weather turned on, the save form asks it after effort, and the saved activity's card and list row show its badge.

- [ ] The feature list reads time, distance, pace, elevation, ahead, effort, weather, description, people; Weather has a switch, starts off, and shows its switch
- [ ] With the default switches the save form's fields are effort, description, people; with Weather on, weather comes after effort
- [ ] Reading gives a stored weather code as itself and `''`, `'Sunny'`, `'hail'`, `'__proto__'` as none; writing refuses an unknown code and accepts each of the five and none (tested)
- [ ] An activity with weather `rain` shows the badge "Rain" after its effort badge; an unknown code shows no weather badge; with Weather off, no weather badge and the effort badge kept (tested)
- [ ] The derived field values type `weather` as its five codes or none: a misspelt code in a consumer is a tsc error
- [ ] The migration adds the column with an ALTER, no table rebuild; the migration replay test passes with every fixture activity reading `weather` null, and the per-field column test covers it as text
- [ ] The worked example in the features architecture doc matches the declaration as written
- [ ] `npm run verify` is green
