---
date: 2026-12-11
closes: [T-177]
---
# Each feature lives in its own folder

From T-177 (owner, 2026-12-11), filed after the explainer of the features architecture; the seams
agreed the same day; revised after `/challenge-plan` (a fact-check and a design critique, findings
re-checked in the code) and the owner's two answers that followed. Terms are the glossary's:
**Feature**, **Field**, **Companion**, **Section**, **Figure**.

## Problem Statement

The features were meant to be self-contained: one place per feature, each maintained on its own, a
new one added without touching the others. T-132 built them by layer instead. A feature is spread
over three lists keyed by its code and kept in sync by tests: its identity (name, icon, switch,
page flag) in the feature list, its storage in the field registry's storage part, how it is asked
and shown in the registry's presentation part. Effort's codes sit in the storage part and its labels
and colours with the activity screens; People's page needs a route file and a line in the root
layout.

Adding Weather today touches about six places, none of them named "weather". The owner, reading the
code for the first time through the explainer, expected one file per feature and an import. Every
feature still to come (rating and weather, tags, kcal, splits) would be built into the layered shape
and harden it.

## Solution

Each feature gets a folder named by its code. Its **declaration**, one file named by its code, holds
everything about it that is data: identity, switch, its fields with their storage and how each is
asked and shown, its labels and colours. The declaration loads no component, so anything may read
it, the data layer included, for the cost of a few strings. The feature's own **components** (its
settings page now, its sections once T-160 lands) sit beside it, one file each, gathered by a small
components file in the folder.

Two lists assemble the folders: the **feature list** of declarations, which everything reads, and the
**components list**, which only the screens that draw a feature's own components read (the page
route now, the cards later). One generic route shows a feature's page.

A gate keeps the line that matters: the data layer, and so every declaration, reaches no component.
It is the existing headless gate's walk and definition of UI, reused, not a second one.

Nothing the walker sees changes, and nothing stored changes.

## User Stories

1. As the owner, I want each feature in a folder named after it, so that I find everything about Weather by opening `weather/`.
2. As the owner, I want a feature that reuses existing kinds of input and display (Weather) to be added as its folder, one line in the feature list, its column in the schema and a generated migration, so that features stay independent as they multiply.
3. As the owner, I want the spec and the docs to say honestly what else a feature of another shape touches (a new kind, a links field, stored settings, a page or a section), so that the promise of independence is not oversold.
4. As an agent building T-157, I want rating and weather to have an obvious place, so that I do not extend three lists and an activities file.
5. As an agent building T-159, I want tags beside people as a sibling folder, reusing the shared names input, display and page kit, so that what they share is visibly what lives outside both.
6. As an agent building T-160 and T-163, I want a feature's sections and page to be component files in its folder, gathered apart from its declaration, so that adding a component never makes the feature list load screens.
7. As an agent, I want a feature's storage declared beside its presentation, so that a field cannot be asked on the save form without being saved.
8. As an agent, I want one order for a feature's fields, the feature list's, so that the save form's order has one source.
9. As an agent, I want a gate that goes red when the data layer reaches a component, so that a declaration never drags screens, stores or the database client into whoever reads it.
10. As an agent, I want that gate to share its walk and its definition of UI with the headless gate, so that "UI" means one thing in the project.
11. As an agent, I want the gate's report to name the chain of imports that broke it, so that I fix the right import.
12. As an agent, I want the types shared by declarations and shared components in a leaf module, so that no shared component imports a list and no cycle closes.
13. As an agent, I want the types of an activity's field values still derived from the declarations, so that a new field is typed everywhere from its first line.
14. As an agent, I want a feature's page declared in its folder, shown by one route and handed its feature as props, so that a page needs no route file, no layout line and no import of a list.
15. As an agent, I want what several features share (the names input, the "who was there" display, the names kit, the stores and the uses registry, the enum field and its badge) to stay shared, so that no feature owns what another needs.
16. As an agent, I want the registry's tests moved with every behaviour kept, and the few assertions that read removed shapes rewritten to the same behaviour, so that the move is proven to change nothing.
17. As an agent, I want the feature list and the registry tests to load without mocking a component or the database, so that the gate's promise is held by the test runner too.
18. As an agent, I want a list of the names that disappear, each checkable by search, so that "nothing declared outside its folder" is checkable.
19. As an agent, I want a worked example of adding a feature, with the touch list of each shape, in the architecture docs, so that the next feature follows the shape without rediscovering it.
20. As the walker, I want the save form, an activity's card and list row, the Features page and the People page to look and behave exactly as before, so that a reorganisation of the code costs me nothing.
21. As the walker, I want the switches I turned off to stay off across the update, so that what I chose stays chosen.
22. As the walker, I want my activities and companions untouched, so that the update loses nothing.
23. As the walker, I want the People page to open from the Features page as before, at the same address and titled "People", so that the new route is invisible to me.
24. As the walker opening a stale link to a feature page that does not exist, I want a plain message and a way back, so that I am never stuck on a blank screen.
25. As an agent running a device check, I want the check hooks that read or write effort and companions to keep working, so that existing check plans run unchanged.

## Implementation Decisions

### The folder

- **One folder per feature**, named by its code: time, distance, pace, elevation, ahead, effort,
  description, people. Time, Distance, Pace, Elevation and Ahead hold a declaration alone; T-160 and
  T-162 give them sections and figures.
- **The declaration**, a file named by the feature's code, typed with `satisfies` the declaration
  shape (never annotated with it, which would erase the literal types). It holds:
  - identity: code, name, icon, description, whether it has a switch, whether it starts on;
  - its fields, each built from its storage and its presentation together, so the pairing is typed
    at the declaration: a column field (the activity's property, its column type, an enum's codes or
    free text) takes a column input and display, a links field (its named-links pair) takes a links
    input and display, and tsc refuses a mismatch;
  - its labels and colours (effort's move here from the activity screens; its codes from the
    storage part).
- **A declaration loads no component and no store.** It imports other declarations' types, the
  shared types, and shared value helpers that load nothing (the enum field's shape, colours by
  type). It never imports a list.
- **Its components**, one file each, beside it: People's page now, sections later. A components file
  in the folder gathers them: `{ page }` now, `{ sections }` added by T-160. A feature with no
  component of its own has none.
- **A page receives its feature as props** (its name, its icon, its declaration): it imports neither
  its declaration through a list nor the list itself.

Shape of a folder, for orientation:

```
features/
  feature.ts         shared types: the declaration shape, the icon, the switches
  index.ts           the feature list: [time, distance, …, people], declarations only
  components.ts      the components list: [people, …], each folder's components file
  people/
    people.ts        declaration
    PeoplePage.tsx   its page
    components.ts    { page: PeoplePage }
  weather/           (T-157)
    weather.ts       declaration only: its input and badge are shared kinds
```

### The lists

- **The feature list** holds the declarations in the Features page's order. Everything that needs
  a feature reads it: the Features page, the preferences, the field registry's functions, the data
  layer.
- **The components list** holds each folder's components file. Only the code that draws a feature's
  own component reads it: the page route now, the cards in T-160.
- **The shared types** (the declaration shape, the feature icon, the switches) live in a leaf module
  of their own, which imports no list. The shared names page and the "who was there" display import
  the icon type from there, so the components list → People's page → names page → list loop can
  never close.
- **The rule:** nothing reachable from a declaration or a component of a feature imports a list. The
  cycle gate enforces it for shared code too.

### The registry becomes generic

- The field registry's functions keep their behaviour and their names: reading and writing the
  stored values, the column and links helpers, the fields that are on, what an activity shows, the
  values a save form gives. They hold no per-feature entry: the fields are the feature list's fields,
  flattened in its order. The flatten is typed explicitly (a bare flatten over the const tuple does
  not compile; an explicit element type does, with no cast).
- **No separate storage list and no separate presentation list.** A feature's fields are its
  outputs: the field-outputs list and the page flag go. A field cannot be declared without its
  storage, so the gap where a field is asked and never saved cannot open.
- **One order:** the save form asks the fields in the feature list's order, which is today's order
  (effort, description, people).
- **The derived types stay as precise as now**: an activity's field values keyed by column and by
  links code, each enum column's codes, the switchable codes, the codes of the features with a page.
  Checked by a prototype under the installed TypeScript during the review.
- **T-132's import rule retires.** "The data layer never reaches how a field is shown" was a proxy
  for "the data layer loads no UI"; the declarations now hold presentation as data, so the rule is
  replaced by the gate below, which states the real line.

### Pages

- **One generic route**, a settings route addressed by the feature's code, so People's page keeps its
  address. It shows the page of the components list for that code, titled with the feature's name,
  and hands the page its feature. The title is declared once in the root layout, as a function of
  the route's code, so it shows from the first frame. The People route file and its layout line go.
- The Features page opens a feature's page by code, as today. A page stays reachable with its feature
  switched off.
- Typed routes: the generated route types are regenerated after the route changes, before the
  type check.

### What People's folder holds, and what stays shared

- **People's own:** its declaration, its page (today's route body), its name changes (rename, merge,
  delete of companions).
- **Shared, staying where they are:** the names input (the input of the names kind, taking a links
  pair) and the "who was there" display (the display of the names kind), which Tags reuses; the
  names kit; the stores, the companions store included, and the uses registry that lists one store
  per pair; the launch loader; the companions repository (database seam).

### The gate

- **One reachability walk and one definition of UI, extracted from the headless gate**: the walk
  follows runtime imports only (a whole `import type` is not followed); a UI module is a component
  file or a module under the components directory, as the headless gate defines it today.
- **The data layer's gate**: following runtime imports from every file of the data layer, every
  module reached is either in the data layer or under an allow-list of directories, each with its
  reason: the feature declarations, the field registry, the sport module. None reached is a UI
  module, a store or a feature's components file. The report names the data-layer file, the chain
  and the module that broke it. A new directory reached is a deliberate allow-list entry with its
  reason.
- It is green on today's tree before anything moves. The headless gate keeps its own entry and its
  own extra rules (no map module, no timer), on the shared walk.

### What does not change

- The database: no schema change, no migration. The persisted feature switches: same codes, same
  shape.
- The check hooks: same commands, same arguments, same results.
- No new `any`, `as any` or `@ts-ignore`. The casts that exist (the keyed record builder, the column
  values read) keep their one-line reason.

### What disappears, checkable by search

The hand-written storage list and presentation list; the page flag, its helper and its type; the
feature's field-outputs list; effort's codes outside effort's folder and its field definition outside
it; the People route file and its line in the root layout; the import rule on how a field is shown.

### What a new feature touches, by shape

For the architecture doc and for honest scope:

| Shape | Touches |
|---|---|
| Reuses an existing kind, stored in a column (Weather) | its folder; a line in the feature list; its column in the schema; a generated migration |
| Needs a new kind of input or display (Rating's stars) | the above; the kind's shared component; the save form's and the card's kind switch (the card's until T-160) |
| Stored as names (Tags) | its folder; a line in the feature list; its tables in the schema and a migration; its named-links pair, repository and store; the uses registry; the launch loader |
| Has its own settings (Kcal) | the above for its shape; its values in the preferences store |
| Has a page or a section | the above for its shape; its components file; a line in the components list |

Removing a feature undoes its row.

### Documentation

A short architecture doc on features: the folder, the two lists and who reads which, the rule that
a declaration loads no component and the gate that holds it, the page route, what stays shared, the
touch list above, and a worked example of adding Weather step by step.

## Testing Decisions

A good test here states behaviour through the public functions: whether a feature is on, which
fields a save form asks, what an activity shows, which values are stored and read, which page a
code opens. None asserts which file holds what, except the gate, whose subject is the import graph.

- **The registry tests, moved** (existing: the feature list's, the fields', the storage's): every
  behaviour kept. Rewritten in form only where they read a shape that goes: the People assertion on
  its field output and page flag (now: People declares the people field and a page), the assertion
  that each field names its feature, the assertion tying a feature's outputs to the registry (now a
  property of the declaration).
- **Loading without mocks**: the feature list's, the fields' and the preferences store's tests load
  without mocking any component, store or the database. The review showed that a declaration
  importing a page makes them fail at import ("NativeDatabase is not a constructor"); this is the
  test runner's side of the gate.
- **The gate** (with the architecture gates; prior art: the headless gate and its fixtures, which it
  shares a walk with): green on the tree; red on a fixture whose declaration imports a component,
  on one whose data-layer file reaches a component through two hops (the report naming both), and
  on one reaching a directory outside the allow-list; green on a whole `import type` of a UI module.
  The headless gate's tests pass unchanged on the shared walk.
- **The page route**: a pure function resolving a code to a page and a title: People gives its page
  and "People"; an unknown code and a feature without a page give none.
- **Existing tests with moved imports**: the repository, mapping, migration replay, registry-to-
  schema and check-hook tests pass with only their import paths and `jest.mock` paths updated,
  device-check tool tests included.
- `npm run verify` green.

Checks only the user can do, in the work's final check on the phone. Before installing the new build,
on the old one: turn one feature switch off (Description), save an activity with effort, a
description and two companions, note the counts of activities and companions, and take screenshots
of that activity's card and list row. Then:

- the activity shows effort, the description and the companions as on the screenshots, same badge
  colour and label;
- the counts are the ones noted, and Description is still off;
- Settings → Features lists the eight features; the People row opens a page titled "People" from the
  first frame;
- the People page renames, merges and deletes as before.

## Existing shape

- **The sport module** (T-131) is the precedent: one file per entry kind holding storage codes and
  presentation (icon, label, colour) as data, read by the data layer, a gate keeping its literals
  inside it. The declaration follows it: data, presentation as data, no component.
- **The headless gate** is the first reachability gate over runtime imports with a definition of UI;
  its walk and predicate are extracted and shared, not copied. The import rules and the cycle gate
  stay as they are, less the retired rule.
- **The names kit and the names input and display** (T-158) are already the shared part of people
  and tags; they stay shared.
- **Extracted to be shared**: the reachability walk and the UI predicate, the generic page route,
  the shared feature types, the registry functions as functions over the feature list. Nothing is
  copied.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| A stale or typed link to a feature page whose code is unknown, or a feature with no page | "This page does not exist" with the header's back | Back |
| A feature's page opened with the feature off | The page, as today | — |
| Persisted switches holding a code no feature has | Ignored, as today; the others apply | — |
| A stored enum code a field does not know | Reads as none, as today | — |
| A declaration made to import a component, a store or a list | The data-layer gate or the cycle gate goes red at verify, naming the chain | Move it to the feature's components file, or take the value as props |
| A field declared without a storage | tsc refuses the declaration | Give it its storage |

Nothing here runs differently on the phone; the failures are the build's, caught before a push.

## Out of Scope

- Building the schema's columns from the declarations, which would remove the schema edit when a
  feature stores something.
- Sections and figures as feature outputs: T-160, T-162. This work only sets where they will go.
- Rating, weather, tags: T-157, T-159.
- A page made of declared settings rendered generically (the owner's `additionalSettings`): People's
  page is custom; the first feature with plain settings (Kcal, T-163) is where it earns its place.
- Moving the stores or the companions repository into feature folders: stores are loaded together at
  launch and the uses registry needs them; the repository is in the database seam.

## Further Notes

- Rejected at the review, with the reason:
  - **Storage in a file of its own, a storage list beside the feature list** (the first version of
    this spec): it kept T-132's import rule, but split one feature over two lists again, with a gap
    where a field is asked and never saved, and a second order.
  - **A declaration that imports its page** (the first version): the feature list then loads the
    page, the database client and the stores; five test files fail at import, and Kcal's page
    (T-163), which writes the preferences that import the list, closes a cycle.
  - **A new reachability gate built on the cycle gate's graph**: it counts type-only imports, so it
    is red on today's tree, and it would define UI a second time beside the headless gate.
  - **Moving the names input and display into People's folder**: they are the names kind, which
    Tags reuses.
- The owner's sketch was one file per feature. It became one folder per feature for one reason: a
  feature's components must stay out of what the data layer and the preferences load. The
  declaration is still the one file that says what the feature is.
- This lands before T-157 so rating and weather are written in this shape, not moved into it.
