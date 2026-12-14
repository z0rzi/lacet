# Features

How a **Feature** (`GLOSSARY.md`) is built, and what adding one touches. Read this before adding a
feature, a field, a feature's page or, once T-160 lands, a section. The terms are the glossary's:
Feature, Field, Companion, Section.

## A folder per feature

Each feature lives in `src/features/<code>/`, the folder named by its code (`effort/`, `people/`).

- **The declaration**, `<code>.ts`, is everything about the feature that is data: its code, name,
  icon and description, whether it has a switch and whether it starts on, its fields, and its own
  labels and colours (effort's codes, labels and colours are in `effort/effort.ts`). It is typed
  `as const satisfies FeatureDeclaration`, never annotated with the type, which would erase the
  literal types the field values are derived from.
- **A field** is declared with its storage and its presentation in one entry (the shape is in
  `src/fields/field.ts`): a column field names the activity row's property, its column type, the
  value it holds (an enum's codes, free text or a count of stars), and a column input and display;
  a links field names its named-links pair and takes a links input and display. A field cannot be
  asked without being stored, tsc refuses a column field with a links display, and a kind its
  column type cannot hold (stars in a text column).
- **Its components**, one file each beside the declaration, are gathered by the folder's
  `components.ts`, each kind optional: a `page` (`people/components.ts`), or the `graph` the map card
  draws, with its fixed height (`elevation/components.ts`); `sections` once T-160 adds them. A feature
  with no component of its own has no components file: today, every feature but People and Elevation.
- **Anything else of the feature's own**, what no other code uses, sits in the folder too.

The shared types are in leaves that import no list: `src/features/feature.ts` (the declaration
shape, the feature icon, a page's props, a folder's components) and `src/fields/field.ts` (the field
shape). The switches' types, `FeatureSwitches` and `SwitchableFeatureCode`, are derived from the
list's codes and so live with the list.

## Where a feature's computation lives

1. **A switch hides a feature's outputs; it never stops a computation.** With Elevation off, the
   route keeps its slope colours and the ahead lines their moving time.
2. **A computation several features share lives in a domain module with one door**, never in one
   feature's folder. The moving time mixes slopes, the walker's history and the sport: it belongs to
   no single feature.
3. **A computation one feature uses lives in its folder**; the second user moves it to a shared
   module.

   The exception: a computation built from the inner parts of a domain module stays in that module,
   even with one feature to show it, since moving it out would open those parts to everyone. The
   trail ahead stays in the elevation module, which smooths and cuts the profile for it. It takes the
   walker's moving times as data (`MovingTimes`) and never reads the curve behind them.
4. **A feature uses another feature's data**, through the shared stores and the data layer, **or its
   switch**, through the feature list. Never its folder.

The elevation module, `src/elevation/`, is the first of these with a door: code outside it imports its
index, which offers by name what that code uses, and files inside it import each other directly. The
module-entry gate holds the door. The module takes no component, hook or store, since the recording
task loads it with no screen. The import rules refuse it React, React Native, the theme's hook, the
store library, the preferences store and the shared stores; the headless gate refuses a component
file among what the task loads ([`seams.md`](seams.md)).

The moving time, `src/movingTime/`, is a domain module beside it: the measure of an outing per Slope
band, each sport's Personal curve, the Form, the store that reads the curves and follows the
activities, and the rule that tells a step from a stop, shared with the current pace. It reads the
elevation module through its entry, and the elevation module never imports it. The recording card reads
it today. It is not behind a door of its own yet.

What each feature's outputs are built from, in the feature list's order:

| Feature | Built from |
|---|---|
| Time | `src/recording/`: the recording's clock (`session.ts`), which shares its definition of a duration with the saved activity (`src/data/activities/duration.ts`) |
| Distance | `src/data/geo/`: the length of a track (`metrics.ts`) |
| Pace | `src/recording/`: the current pace (`currentPace.ts`); an activity's average pace is its distance and its duration, divided where it is shown (`src/activities/format.ts`) |
| Elevation | `src/elevation/`: the graph's profile and slope bands; the height climbed and descended, stored with the outing, is `src/data/geo/`'s |
| Ahead | `src/elevation/`: the progress along the trail, the distance left and the next climb; their moving time is read from the walker's Personal curve and Form, `src/movingTime/`'s |
| Effort | only its stored field |
| Rating | its stored field; a trail's average rating is `src/fields/`'s (`starsValue.ts`) |
| Weather | only its stored field |
| Description | only its stored field |
| People | the companions data: `src/data/companions/` for the known names, and the links each activity is read with (`src/data/db/activitiesRepository.ts`) |

## A feature's folder is closed

Only the folder's own files, the feature list and the components list import from it, type imports
included. The shared files at the root of `src/features/` (the declaration shape, the two lists) are
in no feature's folder, and this rule leaves them open; what a declaration and the data layer may
import of them is below. Everyone else goes another way:

- **Code that is not a feature's** takes what a feature declares from the feature list, which offers
  by name what one declaration alone holds (effort's codes and their type, `EFFORTS` and `Effort`,
  for the check hooks), and a feature's component from the components list.
- **Another feature** goes by rule 4 above: the shared stores, the data layer or the feature list.
- **What two declarations share** goes to a shared type leaf. A declaration never takes it from the
  feature list: that closes a loop, which the cycle gate refuses.
- **What gets a second user** leaves the folder (rule 3) for the store or module it belongs with, as
  the companions' rename, merge and delete sit beside their store.

The feature-folder gate (`src/architecture/featureFolders.ts`, described in [`seams.md`](seams.md))
goes red on any other import, with the file, the file it imports and the way to go instead. It reads
production source, so tests are outside it.

## Two lists

| List | File | Holds | Read by |
|---|---|---|---|
| The feature list | `src/features/index.ts`, `FEATURES` | the declarations, in the Features page's order | everything that needs a feature: the Features page, the preferences store, the field registry (`src/fields/`), and through it the data layer |
| The components list | `src/features/components.ts`, `COMPONENTS` | each folder's components file, by feature code | the screens that draw a feature's own component: the page route, the root layout (the page's title), the Features route (which rows open a page) and the map card with its screen (the elevation graph and its height, `elevationGraph`) |

`COMPONENTS` is typed `satisfies` its shape, never annotated with it, so each entry keeps what it
holds. The codes of the features with a page, `FeaturePageCode`, are derived from the entries that
have one, and `hasFeaturePage(code)` narrows a feature's code to them: Elevation, which has a graph
and no page, gets no row that opens a page and no page at its address.

The feature list's order is the one order: the Features page lists the features in it, and the save
form asks the fields in it (`FIELDS` in `src/fields/storedFields.ts` is the list's fields,
flattened by `fieldsOf`, which gives them one element type: `flatMap` cannot infer one from each
feature's own fields tuple). The field registry holds no per-feature entry: `fieldsOn`, `activityShows`, `trailShows` and
`savedFieldValues` (`src/fields/fields.ts`) and `readFieldValues`, `writeFieldValues`,
`fieldColumnsOf` and `byLinks` (`src/fields/storedFields.ts`) are functions over the list's fields, and the types of
an activity's field values (`FieldValues`, `FieldColumns`, `LinksValues`) are derived from the
declarations.

## A declaration loads no component

A declaration imports types (the shared ones, the colours' `AppColors`) and value helpers that load
nothing (the enum field's wrapper in `src/fields/enumValue.ts`). A type from `src/components/` comes
in by `import type` only, as effort's `EnumField` does. It never imports another feature's
declaration, a list, a store, a component or a components file. The feature list, and with it the data layer and the preferences
store, then loads a few strings per feature, and its tests load with nothing mocked.

Two gates hold the line:

- **The data layer's gate** (`src/architecture/dataLayerReach.ts`, described in
  [`seams.md`](seams.md)): the data layer reaches every declaration through the field registry, so
  a declaration importing a component, a store, a components file or the components list goes red,
  with the chain of imports in the report. The fix is to move the import into the feature's
  components file, or to hand the value to the component as props.
- **The cycle gate** (`src/architecture/__tests__/cycles.test.ts`): a declaration importing the
  feature list, or a feature's component importing the components list, closes a loop.

A page takes its feature as props (`FeaturePageProps`), so it imports neither list.

## The page route

One route shows every feature's page: `app/settings/[feature].tsx`, at `/settings/<code>`.
`featurePage(code)` in the components list resolves a code to the feature's page, its feature and
its title, the feature's name; the route draws the page with its feature, and the root layout
(`app/_layout.tsx`) titles the screen from the same function, so the title shows from the first
frame. An unknown code, or a feature without a page, shows "This page does not exist" with the
header's back. The Features route (`app/settings/features.tsx`) hands its `FeatureList` `hasFeaturePage`,
which rows open a page, and an opener typed by `FeaturePageCode`; a page opens whether its feature
is on or off. A new page touches nothing under `app/`.

## What stays shared

What several features use lives outside every feature folder:

- the names kind: the names input (`src/activities/NamesInput.tsx`), the "who was there" display
  (`src/activities/WhoWasThere.tsx`) and the names kit (`src/namedChoices/`), for Tags (T-159) to
  reuse;
- the enum field and its controls: `src/components/enumField.ts`, `EnumSelector` and
  `src/fields/enumValue.ts`;
- the stars kind: `StarsInput` and `src/fields/starsValue.ts`;
- the tap rule of a choice, a tap on the value chosen clearing it (`src/components/afterTap.ts`):
  `StarsInput` is its one user, and it is generic so the save form's chips (T-167) can share it;
- the badge: its data and the helper per display kind that makes one (`src/fields/badge.ts`, an
  enum value's `enumBadge`, a rating's `starsBadge` and a trail's average rating's
  `averageStarsBadge`), and `BadgeText`, which the card's badge row and `EntitySummary` draw;
- the stores (`src/store/`, the companions store included), the logged rename, merge and delete of a
  companion (`src/store/companionChanges.ts`), which the People page and the check hooks both take,
  the uses registry (`src/store/namedUses.ts`), which reads one store per named-links pair, and the
  launch loader (`src/store/loadStoresAtLaunch.ts`): the stores load together at launch;
- the companions repository (`src/data/companions/`, `src/data/db/companionsRepository.ts`), inside
  the database seam.

## What a new feature touches

By its shape. Removing a feature undoes its row.

| Shape | Touches |
|---|---|
| Reuses an existing kind, stored in a column (Weather) | its folder; a line in `FEATURES`; its column on `activities` in `src/data/db/schema.ts`; a generated migration |
| Needs a new kind of input or display (Rating's stars) | the above; the kind's member in `src/fields/field.ts`, under its column type (a new column type is a `ColumnTypes` entry and its own member, as `integer` is); reading and writing it (`readValue` in `src/fields/storedFields.ts`); the kind's shared component; the save form's kind switch (`fieldControl` in `src/activities/ActivityForm.tsx`, `enteredValue` in `src/fields/fields.ts`); the card's kind switch (`activityShows` in `src/fields/fields.ts`) and the badge helper of its display kind in `src/fields/badge.ts`; if a trail shows it of its family, a case in what a trail shows (`trailShows` in `src/fields/fields.ts`) and the display kind's badge helper for a trail |
| Stored as names (Tags) | its folder; a line in `FEATURES`; its names and links tables in the schema and a migration; its named-links pair (`NAMED_LINKS_PAIRS` in `src/data/db/namedLinks.ts`, whose `NamedLinksPair` is typed by the companions' tables today and widens for a second pair); a repository and a store for it, the companions' generalized to the pair rather than copied; its entry in the uses registry; its load in the launch loader |
| Has its own settings (Kcal) | the above for its shape; its values in the preferences store (`src/settings/preferencesStore.ts`), persisted only if they must survive a restart |
| Has a page or a section | the above for its shape; the component in its folder; its folder's `components.ts`; a line in `COMPONENTS` |

## Adding Weather, step by step

Weather (T-157) is a choice among five values, off at the start, asked with the chips and shown as a
badge: an enum column field, the shape effort already has.

1. **Its declaration**, `src/features/weather/weather.ts`, built as `effort/effort.ts` is: the codes,
   an `EnumField` (name, values, and a label, a colour from the theme's existing roles and a chip
   icon per value), wrapped by `someEnumField` for the field's input and display.

   ```ts
   const WEATHERS = ['sunny', 'cloudy', 'rain', 'snow', 'wind'] as const

   type Weather = (typeof WEATHERS)[number]

   const field = someEnumField<Weather>({
     name: 'Weather',
     values: WEATHERS,
     label: (weather) => LABELS[weather],
     color: weatherColor,
     icon: (weather) => ICONS[weather],
   })

   export const weather = {
     code: 'weather',
     name: 'Weather',
     icon: 'partly-sunny-outline',
     description: 'The weather on an outing, asked when you save it.',
     hasSwitch: true,
     startsOn: false,
     fields: [
       {
         code: 'weather',
         storage: 'column',
         column: 'weather',
         columnType: 'text',
         value: { kind: 'enum', codes: WEATHERS },
         label: 'Weather',
         input: { kind: 'enum', field },
         display: { kind: 'badge', field },
       },
     ],
   } as const satisfies FeatureDeclaration
   ```

   Export only what something outside its file reads: the unused-exports gate refuses the rest.
2. **Its line in the feature list**: `weather` in `FEATURES` (`src/features/index.ts`), at the place
   the Features page lists it, which is also where the save form asks it.
3. **Its column**: `weather: text('weather')`, nullable, on `activities` in
   `src/data/db/schema.ts`. The property is the declaration's `column`.
4. **Its migration**: `npm run db:generate -- --name weather`, the generated SQL and `meta/`
   committed with the schema (README, Database changes). It only adds the column
   (`ALTER TABLE ... ADD`). The migration test checks every column field has a nullable column of
   its declared type, and its replay reads the new column as none on the rows stored before it.
5. **The tests that name the features and the fields** say Weather is there:
   `src/features/__tests__/features.test.ts` (the list, and which features start on),
   `src/fields/__tests__/fields.test.ts` (the fields, their kinds, what is asked and shown) and
   `src/fields/__tests__/storedFields.test.ts` (the columns, reading and writing). The test fixtures
   typed as an activity or a save form's values carry the new column, as none.

Nothing else changes. The Features page lists Weather with its switch, the preferences store keeps
the switch under its code, the save form asks it with the chips while it is on, an activity's card
and list row show its badge, the data layer reads and writes the column, and `FieldValues` carries
`weather` typed as its five codes or none.
