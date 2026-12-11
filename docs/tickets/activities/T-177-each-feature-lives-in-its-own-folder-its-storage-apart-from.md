---
category: refactor
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-12-11
from: T-132
blocked_by: []
---
# T-177: each feature lives in its own folder, its storage apart from its screens

Owner, 2026-12-11, after reading the explainer of the features architecture: a feature was meant to
occupy its own space and be maintained on its own, "one more file, and one import in
`features/index.ts`, and that's it". T-132 built it by layer instead, from a brief that named two
registries: a feature's identity in `src/features/features.ts`, its storage in
`src/fields/storedFields.ts`, how it is asked and shown in `src/fields/fields.ts`, its enum labels
and colours beside its screens (`src/activities/effort.ts`), each list keyed by code and held to the
others by tests. Adding Weather touches all of them, plus the schema and a migration. AGENTS.md:
"split by responsibility, not by layer".

What keeps it from being one file per feature (agent's reading of the code, agreed by the owner):

- The data layer (`activitiesRepository`, the activity mapping and types, `namedLinks`) imports the
  storage list. A file holding both storage and components would make saving an activity load React
  components and close import cycles (component, store, repository, feature, component). Hence one
  folder per feature, its storage in a file with no UI.
- The database column stays in `schema.ts` (the database-engine seam keeps drizzle in `src/data/db/`)
  and the migration is generated into one folder. Neither moves.
- A feature using a kind of input or display that exists touches only its folder; a new kind still
  touches the save form once, until T-160's sections let a feature ship its component.

It goes before T-157, so rating and weather are built in this shape rather than moved after.

## Brief

**Summary:** each feature's declaration lives in its own folder under `src/features/`, its storage in
a file free of UI, assembled by two index files; behaviour is unchanged.

**Current behaviour:** a feature's name, icon, switch and page flag are an entry of `FEATURES`; its
storage an entry of `STORED_FIELDS`; its input and display an entry of `PRESENTATION`; effort's
codes in `storedFields`, its labels and colours in `effortField`; the people field's input and
section among the activity screens. Three tests hold the lists to each other by code.

**Desired behaviour:**

- `src/features/<code>/` per feature: `storage.ts` when it stores something (what `STORED_FIELDS`
  holds for it: column or links pair, type, allowed codes), plain data importing no component, theme
  or React; `<code>.ts` for the rest (name, icon, description, switch, starts on, its fields' input
  and display, its labels and colours); its own components beside them (people: its input and its
  "who was there" section). Time, Distance, Pace, Elevation and Ahead are a `<code>.ts` alone.
- `src/features/storage.ts` lists the storages in the save form's order: the only part of the
  features the data layer imports. `src/features/index.ts` lists the features in the Features
  page's order, for the screens.
- A feature declares its page by what it needs, in place of `hasPage`: a feature with a page carries
  it, one without carries nothing. People's names page is its page.
- What is shared by several features stays shared and outside any folder: the chips and names page
  of `src/namedChoices/` (people, and tags in T-159), `EnumField`, the badge, the selector.
- The types derived from the lists today (an activity's field values, the switchable codes, the
  paged codes) are derived from the two index files, as precisely as now.
- An architecture gate: no `storage.ts` under `src/features/` imports a component, the theme or
  React, proven by a fixture that fails it.
- Nothing a walker sees changes; no migration.

**Key interfaces:**
- `FEATURES`, `featureIsOn`, `showsSwitch`, `FeatureSwitches`: same behaviour, read from `features/index.ts`
- `STORED_FIELDS`, `readFieldValues`, `writeFieldValues`, `byColumn`, `byLinks`: same behaviour, the list from `features/storage.ts`
- `FIELDS`, `fieldsOn`, `activityShows`, `savedFieldValues`: same behaviour, each field's presentation from its feature
- `hasPage`: replaced by the feature's declared page

**Acceptance criteria:**
- [ ] Every feature has a folder under `src/features/`, and nothing about one feature (its codes, labels, colours, storage, input, display, page) is declared outside it
- [ ] The data layer imports `features/storage.ts` and no other file of `src/features/`
- [ ] The new gate goes red on a `storage.ts` that imports a component, the theme or React, and is green on the tree
- [ ] `src/fields/fields.ts`, `src/fields/storedFields.ts` and `src/features/features.ts` are gone or hold no per-feature entry
- [ ] The tests of the three registries pass, moved, with no assertion weakened; the registry-to-schema test and the migration replay test pass unchanged
- [ ] Adding a feature that reuses an existing kind takes its folder, one line in each index file, its column in `schema.ts` and a generated migration: the spec shows it with a fixture or a worked example
- [ ] No `any`, `as any` or `@ts-ignore` added; the casts that exist keep their one-line reason
- [ ] `npm run verify` is green
- [ ] Device: the save form, an activity's card and list row, and the Features and People pages look and behave as before

**Out of scope:**
- Building the schema's columns from the registry, which would remove the `schema.ts` edit
- Sections and figures as feature outputs: T-160, T-162
- Rating, weather, tags: T-157, T-159
