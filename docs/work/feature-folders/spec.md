---
date: 2026-12-11
closes: [T-177]
---
# Each feature lives in its own folder

From T-177 (owner, 2026-12-11), filed after the explainer of the features architecture, and the
seams agreed on the same day. Terms are the glossary's: **Feature**, **Field**, **Companion**,
**Section**, **Figure**.

## Problem Statement

The features were meant to be self-contained: one place per feature, each maintained on its own, a
new one added without touching the others. T-132 built them by layer instead. A feature is spread
over three lists keyed by its code and kept in sync by tests: its identity (name, icon, switch,
page flag) in the feature list, its storage in the field registry's storage part, how it is asked
and shown in the registry's presentation part. Effort's labels and colours sit with the activity
screens; People's input, section, store, name changes and page sit in four directories, and its
page needs its own route file and a line in the root layout.

Adding Weather today touches about six places, none of them named "weather". The owner, reading the
code for the first time through the explainer, expected one file per feature and an import. Every
feature still to come (rating and weather, tags, kcal, splits) would be built into the layered shape
and harden it.

## Solution

Each feature gets a folder named by its code under the features directory. Everything about that
feature that is not shared with another one lives there: its declaration, its storage, its labels
and colours, its components, its store, its page. Two lists assemble the folders: a storage list,
plain data, the only part of the features the data layer reaches; and the feature list, for the
screens.

A feature's storage sits in a file of its own inside its folder, because the data layer must not
load the screens: saving an activity would otherwise pull React components in and close import
cycles. A new gate holds that line for the whole data layer.

A feature's page is shown by one generic route, so a page is declared in the feature's folder and
nowhere else. Its fields are declared in the feature itself, so the separate presentation list and
the test tying a feature's outputs to the registry disappear: the tie becomes structural.

Adding a feature that reuses an existing kind of input and display then takes its folder, one line
in each list, its column in the schema, and a generated migration. Nothing the walker sees changes,
and nothing stored changes.

## User Stories

1. As the owner, I want each feature in a folder named after it, so that I find everything about Weather by opening `weather/`.
2. As the owner, I want adding a feature to touch its folder and two list lines (plus the schema and a migration when it stores something), so that features stay independent as they multiply.
3. As the owner, I want removing a feature to be deleting its folder and its two lines, so that a feature dropped leaves no remains scattered in the app.
4. As an agent building T-157, I want rating and weather to have an obvious place, so that I do not extend three lists and an activities file.
5. As an agent building T-159, I want tags to sit beside people as a sibling folder, so that what they share is visibly what lives outside both.
6. As an agent, I want a feature's storage in a file with no UI, so that the data layer can read it without loading screens.
7. As an agent, I want a gate that goes red when the data layer reaches a component or React, so that the line holds without a reviewer remembering it.
8. As an agent, I want the gate to explain the chain of imports that broke it, so that I fix the right import.
9. As an agent, I want a feature's fields declared inside the feature, so that a field cannot belong to a feature that does not list it.
10. As an agent, I want the types of an activity's field values still derived from the declarations, so that a new field is typed everywhere from its first line.
11. As an agent, I want a feature's page declared in its folder and shown by one route, so that a page needs no file in the routes and no line in the root layout.
12. As an agent, I want a feature's files never to import the feature list, so that the list can import them without a cycle.
13. As an agent, I want what several features share (the name chips, the names page, the enum field and its badge, the named-link uses) kept outside every feature folder, so that no feature owns what another needs.
14. As an agent, I want the existing registry tests moved with no assertion weakened, so that the move is proven to change nothing.
15. As an agent, I want a worked example of adding a feature in the architecture docs, so that the next feature follows the shape without rediscovering it.
16. As the walker, I want the save form, an activity's card and list row, the Features page and the People page to look and behave exactly as before, so that a reorganisation of the code costs me nothing.
17. As the walker, I want my feature switches kept across the update, so that what I turned off stays off.
18. As the walker, I want my activities and companions untouched, so that the update loses nothing.
19. As the walker, I want the People page to open from the Features page as before, titled "People", so that the new route is invisible to me.
20. As the walker opening a stale link to a feature page that does not exist, I want a plain message and a way back, so that I am never stuck on a blank screen.
21. As an agent running a device check, I want the check hooks that read or write effort and companions to keep working, so that existing check plans run unchanged.
22. As the owner reading the debug log, I want nothing logged differently, so that field reports read the same before and after.

## Implementation Decisions

### The shape

- **One folder per feature**, named by the feature's code, under the features directory: time,
  distance, pace, elevation, ahead, effort, description, people.
- In each folder:
  - **the feature's declaration**, in a file named by its code: name, icon, description, whether it
    has a switch, whether it starts on, its fields with how each is asked and shown, its labels and
    colours, its page if it has one;
  - **its storage**, in a file of its own, only for a feature that stores something: per field, a
    column of the activity (property, type, the kind of value: an enum's codes or free text) or a
    named-links pair. Plain data: it imports nothing but other storage files and type-free helpers;
  - **its own components and logic**: People's names input, its "who was there" section, its store,
    its name changes (rename, merge, delete) and its page.
- **Two lists**, beside the folders:
  - the **storage list**, the storages in the save form's order. It is what the field registry's
    storage functions read, and the only part of the features the data layer reaches;
  - the **feature list**, the features in the Features page's order. It is what the screens read.
- **A feature's files never import the feature list.** They import their own folder, the storage
  list when they need another feature's storage, and shared code. A page that needs its own
  feature's name or icon takes it from its own declaration file.
- **What several features share stays outside every folder**, where it is today: the name chips,
  the names page and the name changes' generic part (people now, tags in T-159), the named-link
  uses, the enum field, its badge and selector, the enum value reader.

### The registry becomes generic

- The field registry's functions keep their behaviour and their names: reading and writing the
  stored values, the column and links helpers, the fields that are on, what an activity shows, the
  values a save form gives. They hold no per-feature entry any more: they are built from the two
  lists.
- **A feature's fields are declared inside it.** The separate presentation list goes, and so does
  the feature's list of field outputs: a feature's fields are its outputs. The test that tied the
  two becomes structural and is dropped; every other registry assertion stays.
- **The pairing of a field's storage and its presentation stays typed** as today: a column field
  takes a column input and display, a links field a links input and display, and tsc refuses a
  mismatch.
- **The derived types stay as precise as now**: an activity's field values keyed by column and by
  links code, the enum codes of each column, the switchable codes, the codes of the features with a
  page. They are derived from the two lists.

### Pages

- **A feature declares its page**, in place of the page flag. A feature with no page declares
  nothing. People declares its names page.
- **One generic route** shows a feature's page, addressed by the feature's code and titled with its
  name. The People route file and its line in the root layout go. The Features page opens a
  feature's page through this route.
- A page stays reachable with its feature switched off, as today.

### Gates

- **New: the data layer loads no UI.** Following imports from every file of the data layer, through
  the resolved import graph the cycle gate already uses, no file reached is a component (`.tsx`)
  and none imports React, React Native or an Expo UI package. The report names the data-layer file,
  the chain and the offending import. It is green on today's tree before anything moves, and a
  fixture proves it red.
- **Kept**: the import rule that the data layer does not reach how a field is asked and shown (its
  target follows the move); the cycle gate, which catches a feature importing the feature list; the
  persistence seam; the registry-to-schema test and the migration replay test, unchanged; the
  unused-exports gate, whose entries for the registry files follow the move.

### What does not change

- The database: no schema change, no migration. The persisted feature switches: same codes, same
  shape, so nothing to migrate.
- The check hooks: same commands, same arguments, same results.
- No new `any`, `as any` or `@ts-ignore`. The casts that exist (the keyed record builder, the column
  values read) keep their one-line reason.

### Documentation

- A short architecture doc on features: the folder, the two lists, the storage rule and its gate,
  the page route, and a worked example of adding Weather step by step. The explainer showed what an
  owner needs from it.

## Testing Decisions

A good test here states behaviour through the public functions: whether a feature is on, which
fields a save form asks, what an activity shows, which values are stored and read. None asserts
which file holds what, except the new gate, whose subject is the import graph.

- **The registry tests, moved** (existing: the feature list's, the fields', the storage's): every
  assertion kept, except the one tying a feature's outputs to the registry, which the shape makes
  structural. Their imports follow the code. Passing unchanged is the proof the move changed
  nothing.
- **The data-layer gate** (new, with the other architecture gates; prior art: the cycle gate and
  the import rules): green on the tree; red on a fixture whose storage file imports a component,
  and on one whose data-layer file reaches React through two hops, the report naming the chain.
- **The generic page route**: a pure function resolving a code to the feature's page and title,
  tested for People and for an unknown code.
- **Existing gates and data tests**: the registry-to-schema test, the migration replay test, the
  repository and mapping tests, the check-hook tests, the cycle gate, all green unchanged.
- `npm run verify` green.

Checks only the user can do, all in the work's final check on the phone:

- the save form, an activity's card and list row show effort, the description and the companions as
  before;
- the Features page lists the eight features, its switches work, and the People row opens the
  People page titled "People";
- the People page renames, merges and deletes as before;
- after the update, the switches turned off before it are still off.

## Existing shape

- **The sport module** (T-131) is the closest: one list of entries read as values, its codes the
  module's own, a gate keeping its literals inside it. The feature folders follow its idea one level
  up: what belongs to one entry lives with that entry.
- **The import rules and the cycle gate** are the first instances of a gate over imports; the new
  gate reuses their source scan and resolved import graph, adding a reachability walk.
- **The name chips and names page** (T-158) are already the shared part of people and tags; they
  stay where they are, and People's folder keeps only what is People's.
- **Extracted to be shared**: the generic page route, and the registry functions as functions over
  the two lists. Nothing is copied.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| A stale or typed link to a feature page whose code is unknown, or a feature with no page | A plain "This page does not exist" with the header's back | Back |
| A feature's page opened with the feature off | The page, as today | — |
| Persisted switches holding a code no feature has | Ignored, as today; the others apply | — |
| A stored enum code a field does not know | Reads as none, as today | — |
| A storage file made to import a component | The data-layer gate goes red at verify, naming the chain | Move the import to the feature's declaration |
| A feature's file made to import the feature list | The cycle gate goes red at verify | Import the feature's own declaration |

Nothing here runs differently on the phone; the failures are the build's, caught before a push.

## Out of Scope

- Building the schema's columns from the storage list, which would remove the schema edit when a
  feature stores something.
- Sections and figures as feature outputs: T-160, T-162.
- Rating, weather, tags: T-157, T-159.
- Declaring a page as a list of settings rendered generically (the owner's `additionalSettings`):
  People's page is custom; the first feature with plain settings (kcal, T-163) is where a generic
  settings page earns its place.
- Moving the companions repository: the database engine stays in its seam.

## Further Notes

- The owner's sketch was one file per feature. It became one folder per feature for one reason, the
  data layer's import chain; the folder still holds everything about its feature.
- This lands before T-157 so rating and weather are written in this shape, not moved into it.
