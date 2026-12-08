---
category: enhancement
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-11-28
blocked_by: []
---
# T-132: the app's features come from one list, each with a switch, and the save form's fields from a registry

Piece 1 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). The others: T-157 rating and weather, T-158 people, T-159 tags, T-160 cards built from sections, T-161 the card's edit mode, T-162 figures, T-163 kcal, T-164 splits, T-165 the notification. T-166 is the first-launch picker, an idea.

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Pill**, **Sport**. ADR 0005 holds: a sport is settings, never a branch.

## Why

A growing set of small ideas (who was there, a rating, the weather, kcal, splits) that each walker
wants a different subset of, and that today would each mean edits in the same shared files (the save
form, the activity card, the pill's figures, the schema). It started as "plugins, the way Obsidian
has them" (owner's brainstorm, 2026-11-25 to 2026-11-28) and ended as an internal list of features.

## Settled for the whole work

**The system**

- No code is loaded at runtime. A feature is compiled in: one typed object, in one list.
- A feature is a topic with any number of outputs: fields, sections, figures, its own settings,
  conditions. Elevation gives the graph, the gain and the loss.
- The 13 features: Time and Distance (a figure each, no switch); Pace (pace or speed, one figure);
  Elevation (graph; gain, loss); Ahead (ahead lines); Splits (table; current split); Kcal (figure,
  own page); Effort, Rating, Weather (a field each, shown as badges); Description (field and its
  text as a section); People and Tags (field, section, own page).
- Each feature but Time and Distance has one switch for the whole app. Off: its field is not asked,
  its sections and figures are gone from every card, the pill and the notification, and its stored
  values are kept and come back with it. On at the start: Pace, Elevation, Ahead, Effort,
  Description, Rating, People, Splits. Off: Weather, Tags, Kcal.
- A value getter is a plain function, tested first, with one input for a recording in progress and
  a saved activity: the segments of points, the timing and the sport (agent's call).
- Conditions are about data, never about the sport. A sport only sets defaults.
- A slot is built only where two occupants exist.

**Settings**

- Settings gains one row, Features: a flat list, each row an icon, a name, a one-line description
  and the switch, with a chevron only when the feature has its own page (Kcal, People, Tags). A line
  at the top says the cards and the pill are arranged from the card's Edit.
- No per-sport page in Settings: layouts are edited on the card (T-161). No "asked on save" per
  sport: a field is asked whenever its feature is on.
- The look follows the Cashew app the owner showed: group headings in the accent colour, rows of
  icon, title, grey subtitle and a trailing control, editable lists with an eye, a bin and a handle.

**Storage** (council of five, 2026-11-28, and the grilling)

- One nullable typed column per field on `activities`, enum values stored as stable codes. People
  and tags have their own tables.
- No `CHECK` per column: the registry validates at the repository boundary, and a stored code it
  does not know reads as unknown and never throws.
- An option retired later stays in the registry, hidden on save and still shown on old activities.
- A test ties the registry to the schema; a test replays every migration over fixture rows.
- Per-sport choices are persisted as differences from the defaults only (agent's call).

## Dropped

- Community plugins that run code, declarative packs, `register()` calls at load.
- A generic (activity, field, value) table, a JSON column, fields created by the user.
- Energy and "how it felt" (they repeat effort); a step count.
- One feature per figure: the Features page would hold a switch for gain and one for loss.
- Per-sport pages in Settings, a "You" page, one section order shared by the three cards,
  per-sport "asked on save", "Copy to another sport".

## Reservation

Every save form shows every field whose feature is on, whatever the sport: a daily short walk gets
the form of a long hike. Save comes first to soften it. A per-sport override is the fix if it hurts.

## Rulings revised

Of the archived spec `2026-11-06-hiking-ux-design`: D11 and 4.2 (four fixed figures), D60, D62, D63
(the graph is always the head), 4.10 (fixed order of the details), 4.11 and the record-activity
spec ("Name and effort are needed"). The check hook `record save <name> [--effort]` reads effort too.

Folded in on 2026-11-28: T-13 (people, now T-158), T-32 (kcal, now T-163), T-85 (notification, now
T-165).

## Brief

**Summary:** the app has one list of features, each with a switch on a Features page, and the save
form's fields come from a registry that effort and description are the first two occupants of.

**Current behaviour:** the save form, the activity card and the schema name effort and `comments`
one by one. Effort is required: the column is not null and the form refuses a save without it.
Settings is a flat page with two rows and one choice. No engine runs SQLite in Jest, so no
migration is tested.

**Desired behaviour:**

- One list of features, each a typed object: its name, icon, one-line description, whether it has a
  switch, whether it starts on, and its outputs. This piece declares the features whose outputs
  exist today (Time, Distance, Pace, Elevation, Ahead, Effort, Description); only fields are read
  from the list here, sections and figures follow in T-160 and T-162.
- A persisted set of the features the walker turned on or off, holding only what differs from the
  defaults. A failed hydration reads as the defaults.
- Settings shows a Features row; its page lists the features as above, with a switch on each that
  has one. The Settings page scrolls.
- A field registry: each field's column, its input, how its value shows, and its feature. The save
  form asks the fields whose feature is on, in the registry's order. A feature turned off hides its
  field's values everywhere and keeps them stored.
- Effort becomes optional: the column loses its not null through a table rebuild done in one
  transaction, every row copied. An activity saved without effort shows no effort badge. The check
  hook `record-save` accepts a save without effort.
- Description is today's `comments` column, moved into the registry unchanged. In a trail's list of
  activities, an activity's description shows under its name, cut to two lines; a tap opens the
  activity, as a tap on the row does.
- The save form puts the name and the Save button first, the optional fields below.
- A stored enum code the registry does not know reads as unknown, shows nothing and never throws.
- A SQLite engine runs in Jest as a dev dependency; a test replays every migration over fixture
  rows and finds every activity afterwards, and a test ties the registry's columns to the schema.

**Key interfaces:**
- `EnumField`, `EnumSelector`, `EnumBadge`: reused as they are; the registry holds effort's
  `effortField` and takes over the sport's `sportField` wiring where the form reads it
- `SettingsRow`: gains the subtitle and trailing-control shape the Features page needs
- `preferencesStore`: holds the feature switches beside `paceSpeedBySport`, same partialize pattern
- `activities.effort`: nullable; `Effort | null` through the activity types and mapping

**Acceptance criteria:**
- [ ] The feature list has one entry per feature named above, and a test fails when a feature has no name, icon or description
- [ ] Turning Effort off removes the effort selector from the save form and the effort badge from cards and list rows; turning it on brings both back with the stored values
- [ ] Turning Description off hides the description field and its text everywhere; the stored text is back when it is turned on
- [ ] The feature switches survive a restart, and a failed hydration shows the defaults
- [ ] An activity saves with no effort, and shows no effort badge
- [ ] The migration test replays migrations 0000 to the newest over fixture activities and reads every one back, tracks included
- [ ] A test fails when a registry field has no column of the declared type in the schema
- [ ] A stored effort code that is not in the registry reads as unknown and renders no badge
- [ ] In a trail's list of activities, a description shows on two lines at most under the name
- [ ] On the save form, the name and Save come before the optional fields
- [ ] `record-save` with no effort saves the activity
- [ ] Device: the Features page lists the features, and a switch takes effect on the save form and on an activity's card without a restart
- [ ] Device: after the update, the count of activities is the one before it, and an old activity shows its track and its effort
- [ ] **User:** the Features page reads well and is easy to find

**Out of scope:**
- Rating, weather, people, tags: T-157, T-158, T-159
- Sections, the head, the card's edit mode, figures: T-160, T-161, T-162
- The first-launch picker: T-166
- Editing a saved activity's fields: T-15
