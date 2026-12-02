---
category: enhancement
size: L
triage: needs-grilling
priority: next
origin: owner
filed: 2026-11-28
blocked_by: [T-131]
---
# T-132: an activity's fields, the sheet's sections and the pill's figures come from one list of features

Parked brainstorm (owner, 2026-11-25 to 2026-11-28). It started as "plugins, the way Obsidian has
them" and ended as an internal system of **features**: what an activity records, what the bottom
sheet shows and what the top pill reads are no longer written into the screens one by one, they
come from one list. The reason: a growing set of small ideas (who was there, a rating, the weather,
kcal, splits) that each user wants a different subset of, and that today would each mean edits in
the same shared files (`ActivityForm.tsx`, `ActivityInfoSheet.tsx`, `recordingFigures.ts`,
`schema.ts`).

T-131 (the activity type) comes first: the choices below are kept per type.

## Landed

**The system**

- No code is loaded at runtime. A feature is compiled in: one typed object, in one list.
- A feature groups up to five shapes: a value getter, an input field, a section component, its own
  settings, and conditions.
- A value getter is a plain function, tested first: one value feeds several places (pill,
  notification, saved summary) and must have one implementation. Components are normal React Native.
- Conditions are about data, never about the activity type: "a trail is followed", "the track has
  times". No feature is refused to a type in code (owner, 2026-11-28: a hiker may want splits). The
  type only sets defaults.
- A slot is built only where two occupants exist.

**Fields** (what the save form asks)

- The set: effort (values `easy` to `max` and their labels unchanged, becomes optional),
  description (today's `comments` column), rating (1 to 5), weather (set by the user), people, tags.
- A field's toggle means "ask on save". A value already stored keeps showing on its activity, and a
  filter offers a field as long as some activity has a value for it.
- A trail's rating is the average of the ratings of its activities, not a field of its own.
- An activity's description shows as a comment on its trail, in the list of that trail's
  activities.
- Storage (council of five, 2026-11-28, four for): one nullable typed column per field on
  `activities`, enum values stored as stable codes (never labels or positions), one registry in
  code that the form, the display and the filter read. People and tags have their own tables.
  `effort` loses its `notNull` before V0 has users, since that is a table rebuild.
- From the council, taken: an option retired later stays in the registry, hidden on save and still
  shown on old activities; a stored code the registry does not know reads as unknown and never
  throws; a test ties the registry to the schema; a test replays every migration over fixture rows.

**The sheet and the pill**

- A section is a component, allowed only where the screen scrolls (activity and trail details).
- A section opts in to being the **head**, what the collapsed card shows (today always the
  elevation graph, `sheetHeaderHeight` in `src/map/sheetHeader.ts`), by declaring one fixed height.
  It draws the same thing as head and as section. Heads may differ in height; the map's buttons
  move when the head changes, not while it is watched.
- The figures are the top pill's cells (`recordingFigures`, a fixed tuple of four today: time,
  distance, pace or speed, gain), later the notification's.
- Settings for tinkerers, kept per activity type: pick the head, order and hide the details, pick
  the figures, pick what the activity list row shows (the owner wants who was there).
- The open card follows its content's height and scrolls past a threshold; the collapsed card never
  moves by itself; no periodic measuring, the card reacts when its content changes size.

**Order of the build** (the owner left it to the agent, 2026-11-28)

1. T-131.
2. The field registry, with effort and description moved into it as its first two occupants, and
   effort made optional. They are not added after and removed later: they are the two existing
   instances the registry is extracted from.
3. Rating, weather, people, tags; the "ask on save" toggles.
4. Sections and the head.
5. Figures.
6. The per-type settings.
7. Features that are only built on it: kcal (a figure, a line on the saved activity, sex, age and
   weight as its settings), splits (a section, and the current split as a figure), next climb and
   walking time moved in, the stats in the recording notification.

## Dropped

- Community plugins that run code: no sandbox on a location app, an API frozen for strangers, no
  native reach.
- Declarative packs (a tile overlay, a trail collection, a field set given by a manifest): set
  aside when the idea became internal only.
- `register()` calls at load, as Obsidian has: nothing loads at runtime, a typed object is checked
  by the compiler.
- One on/off switch per feature: fields, sections and figures each have their own control.
- A generic table of (activity, field, value), and a JSON column: adding a nullable column is the
  migration that cannot fail, and columns give the typing for free.
- Fields created by the user: too far for now; they would get a table beside the columns.
- Energy and "how it felt" as fields: they repeat effort.
- A step count: dropped for now (owner, 2026-11-28); it needs a sensor seam and a stored value.
- A `CHECK` constraint per enum column (one council seat): changing one rebuilds the table that
  holds the tracks. Not ruled by the owner, see Open decisions.

Filed apart: the camera button (T-88), the route coloured by speed, the filter menu, the website.

## Reservation

The scope is large for an app with no users: four choices, each kept per activity type. The
sections slot has one real occupant today, the elevation graph; splits and photos are not built.
Fields are where both the occupants and the need exist, hence their place in the order.

## Folded in (owner, 2026-11-28)

- T-13, a persons field on the save screen: "Record who you hiked with, with autocomplete." It is
  the people field.
- T-32, kcal burnt at the end of a hike.
- T-85, hike stats in the recording notification: the text is a constant in
  `RECORDING_OPTIONS.notification` (`src/recording/options.ts`), handed once to the location port;
  whether the port can update it during a recording is unchecked.

## Collisions (scan of 2026-11-28)

Rulings of the archived spec `2026-11-06-hiking-ux-design` that this revises:

- D11 and its 4.2, "Four figures in the pill: time, distance, pace, gain": the figures become a
  choice.
- D60, D62, D63, "The graph has one placement: it is the graph card's header", the owner's "keep
  the graph always visible": the head becomes a choice.
- Its 4.10 (D25, D81, D95), the fixed order of the details of the trail, activity and recording
  cards: the order becomes a choice.
- Its 4.11 and the record-activity spec, "Name and effort are needed.": effort becomes optional.
  The check hook `record save <name> [--effort]` (`src/checkHooks/hooks.ts`) reads it too.

T-122 (ready, the open card re-snaps to its new measured height, owner's ruling of 2026-11-18)
goes first and is the rule this keeps. Its Brief sets scrolling aside; here scrolling starts only
past a threshold, which is the same direction if the threshold is the existing cap of 80% of the
screen (`OPEN_TOP_MAX_RATIO`, `src/map/sheetSnapPoints.ts`, D68).

T-131 holds open where the type is chosen and shown. Built as this Ticket's first field in all but
name, it should not write a second way of adding a column, a form field and a badge.

**Note, 2026-12-02** (grilling of T-131, owner's word). T-131 is this Ticket's piece 1, "sports", and is ready: read "sport" where this Ticket says "type". The cut, in order: (1) T-131, sports; (2) the field registry and the fields, people among them; (3) T-144, the learned estimate, which needs 1 and 2; (4) sections, the head, figures and the per-sport settings; (5) what is built on top (kcal, splits, the notification's stats). Pieces 2, 4 and 5 stay here. Moving time leaves step 7: T-144 holds it. T-131 already keeps the pace-or-speed choice per sport, the first of the per-sport choices, and prefills the activity's name (T-30, folded there). ADR 0005 records that a sport is settings, never a branch in the code.

## Open decisions

- Settled (owner, 2026-11-28): T-131 first; storage by columns; the field set; the toggle hides the input only; no feature is tied to a type in code.
- How this is cut into Tickets or specs, along the order above: *fine for grilling*
- The glossary term, feature or plugin, and the terms for field, section, head and figure: *fine for grilling*
- The scroll threshold of the open card, the existing 80% cap or another: *fine for grilling*
- The ahead lines (trail end, next climb): data the host draws as today, or a text component: *fine for grilling*
- Whether one getter input serves a recording in progress and a saved activity (unchecked in the code): *fine for grilling*
- The figures: how many cells, how they are picked, where kcal shows (pill, save screen, details): *fine for grilling*
- The kcal formula and its settings; what a split is (per km, per mile, by time): *fine for grilling*
- The settings screen for these choices, and where they are stored: *fine for grilling*
- The activity list row: one badge or several, and how people show in it: *fine for grilling*
- Weather's values, the rating input, managing the lists of people and tags (rename, delete, merge), autocomplete: *fine for grilling*
- Values checked at the database boundary or by a `CHECK` per column: *fine for grilling*
- The rating of a trail never walked, and of an activity with no trail: *fine for grilling*
- How descriptions read as comments in the trail's list of activities: *fine for grilling*
- Whether the notification can be updated during a recording (T-85's unchecked point): *fine for grilling*
- The spec's Existing shape (effort's `EnumField`, `EnumBadge`, `EntityListItem`) and Failure modes sections: *fine for grilling*
