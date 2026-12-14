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
  `components.ts`: `{ page }` today (`people/components.ts`), `{ sections }` once T-160 adds them. A
  feature with no component of its own has no components file: today, every feature but People.
- **Anything else of the feature's own** sits in the folder too: People's name changes
  (`people/companionChanges.ts`) are the rename, merge and delete its page offers.

The shared types are in leaves that import no list: `src/features/feature.ts` (the declaration
shape, the feature icon, a page's props, a folder's components) and `src/fields/field.ts` (the field
shape). The switches' types, `FeatureSwitches` and `SwitchableFeatureCode`, are derived from the
list's codes and so live with the list.

## Two lists

| List | File | Holds | Read by |
|---|---|---|---|
| The feature list | `src/features/index.ts`, `FEATURES` | the declarations, in the Features page's order | everything that needs a feature: the Features page, the preferences store, the field registry (`src/fields/`), and through it the data layer |
| The components list | `src/features/components.ts`, `COMPONENTS` | each folder's components file, by feature code | the screens that draw a feature's own component: the page route, the root layout (the page's title) and the Features route (which rows open a page) |

`COMPONENTS` is typed `satisfies` its shape, never annotated with it, so its keys stay the codes of
the features with a page: `FeaturePageCode`, which `hasFeaturePage(code)` narrows a feature's code to.

The feature list's order is the one order: the Features page lists the features in it, and the save
form asks the fields in it (`FIELDS` in `src/fields/storedFields.ts` is the list's fields,
flattened by `fieldsOf`, which gives them one element type: `flatMap` cannot infer one from each
feature's own fields tuple). The field registry holds no per-feature entry: `fieldsOn`, `activityShows`, `trailShows` and
`savedFieldValues` (`src/fields/fields.ts`) and `readFieldValues`, `writeFieldValues`,
`fieldColumnsOf` and `byLinks` (`src/fields/storedFields.ts`) are functions over the list's fields, and the types of
an activity's field values (`FieldValues`, `FieldColumns`, `LinksValues`) are derived from the
declarations.

## A declaration loads no component

A declaration imports types (the shared ones, the colours' `AppColors`), other declarations, and
value helpers that load nothing (the enum field's wrapper in `src/fields/enumValue.ts`). A type from
`src/components/` comes in by `import type` only, as effort's `EnumField` does. It never imports a list, a store, a
component or a components file. The feature list, and with it the data layer and the preferences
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
- the stores (`src/store/`, the companions store included), the uses registry
  (`src/store/namedUses.ts`), which reads one store per named-links pair, and the launch loader
  (`src/store/loadStoresAtLaunch.ts`): the stores load together at launch;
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
