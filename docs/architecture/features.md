# Features

How a **Feature** (`GLOSSARY.md`) is built, and what adding one touches. Read this before adding a
feature, a field, a feature's page or a section. The terms are the glossary's: Feature, Field,
Companion, Section, Card.

## A folder per feature

Each feature lives in `src/features/<code>/`, the folder named by its code (`effort/`, `people/`).

- **The declaration**, `<code>.ts`, is everything about the feature that is data: its code, name,
  icon and description, whether it has a switch and whether it starts on, its fields, its sections,
  and its own labels and colours (effort's codes, labels and colours are in `effort/effort.ts`). It
  is typed `as const satisfies FeatureDeclaration`, never annotated with the type, which would erase
  the literal types the field values are derived from. Its switch shows on the Features page once it
  has a field or a section: before, turning it off would change nothing.
- **A field** is declared with its storage and its presentation in one entry (the shape is in
  `src/fields/field.ts`): a column field names the activity row's property, its column type, the
  value it holds (an enum's codes, free text or a count of stars), and a column input and display;
  a links field names its named-links pair, says what one of its names is called, one and several
  (`noun`: "companion", "companions"), and takes a links input and display, the display giving the
  word that opens its line on a row (`rowWord`: People's "with"), or none for no line (Tags'). A field cannot be
  asked without being stored, tsc refuses a column field with a links display, and a kind its
  column type cannot hold (stars in a text column).
- **Its components**, one file each beside the declaration, are gathered by the folder's
  `components.ts`: a `page` (`people/components.ts`) and `sections`, the component of each section the
  feature declares, by the section's code (`ahead/components.ts`). The file is typed
  `satisfies FeatureComponents<typeof ahead>`, its own declaration: tsc refuses a section declared
  with no component, and a component of no section declared. A feature with no component of its own
  has no components file: today, every feature but Elevation, Ahead, Description, People and Tags.
- **A section** is declared with its code, its name, what its subject must have for it to ever hold
  data, and its fixed height as a card's head, by the font scale, if it can be one ([Sections](#sections)).
- **Anything else of the feature's own**, what no other code uses, sits in the folder too.

The shared types are in leaves that import no list: `src/features/feature.ts` (the declaration
shape, the feature icon, a page's props), `src/fields/field.ts` (the field shape) and
`src/card/section.ts` (the section shape). The shape of a folder's components is apart, in
`src/features/featureComponents.ts`: a section's component takes the card's subject, whose types are
read from the declarations, so a declaration importing it would close a loop. The switches' types,
`FeatureSwitches` and `SwitchableFeatureCode`, are derived from the list's codes and so live with the
list.

## Where a feature's computation lives

1. **A switch hides a feature's outputs; it never stops a computation.** With Elevation off, the
   route keeps its slope colours and the ahead lines their moving time.
2. **A computation several features share lives in a domain module with one door**, never in one
   feature's folder. The moving time mixes slopes, the sport and the past outings of the walker
   and their company: it belongs to no single feature.
3. **A computation one feature uses lives in its folder**; the second user moves it to a shared
   module.

   The exception: a computation built from the inner parts of a domain module stays in that module,
   even with one feature to show it, since moving it out would open those parts to everyone. The
   trail ahead stays in the elevation module, which smooths and cuts the profile for it. It takes the
   moving times of the outing as data (`MovingTimes`) and never reads the curves behind them.
4. **A feature uses another feature's data**, through the shared stores and the data layer, **or its
   switch**, through the feature list. Never its folder.

The elevation module, `src/elevation/`, is the first of these with a door: code outside it imports its
index, which offers by name what that code uses, and files inside it import each other directly. The
module-entry gate holds the door. The module takes no component, hook or store, since the recording
task loads it with no screen. The import rules refuse it React, React Native, the theme's hook, the
store library, the preferences store and the shared stores; the headless gate refuses a component
file among what the task loads ([`seams.md`](seams.md)).

The moving time, `src/movingTime/`, is a domain module beside it: the measure of an outing per Slope
band, each sport's Personal curve, the Companion curves, the Form, the store that reads the curves
and follows the activities, and the rule that tells a step from a stop, shared with the current
pace. A Companion curve is the Personal curve's computation (`personalCurve.ts`) over the sport's
outings that companion was on. The store reads the curves asked for together in one pass, each
outing read and measured once (`savedOutings.ts`), and keeps the Companion curves by the key of the
companion's name. Given a company's curves, `movingTimes` takes in each Slope band the slowest of
the walker and each companion, and gives Rough times when a companion who never set the pace is
slower than the walker. The module reads the elevation module through its entry, and the elevation
module never imports it. Ahead's section, on the recording card, reads it today. It is not behind a
door of its own yet.

What each feature's outputs are built from, in the feature list's order:

| Feature | Built from |
|---|---|
| Time | `src/recording/`: the recording's clock (`session.ts`), which shares its definition of a duration with the saved activity (`src/data/activities/duration.ts`) |
| Distance | `src/data/geo/`: the length of a track (`metrics.ts`) |
| Pace | `src/recording/`: the current pace (`currentPace.ts`); an activity's average pace is its distance and its duration, divided where it is shown (`src/activities/format.ts`) |
| Elevation | `src/elevation/`: the graph's profile and slope bands; the height climbed and descended, stored with the outing, is `src/data/geo/`'s |
| Ahead | `src/elevation/`: the progress along the trail, the distance left and the next climb; their moving time is read from the walker's Personal curve and Form and the Companion curves of the session's company, `src/movingTime/`'s, by `src/recording/useCurveAndForm.ts`, which holds them to the recording's live points and company, with People on or off; their wording is beside the trails' other texts (`formatTrailAhead`, `src/trails/format.ts`) |
| Effort | only its stored field |
| Rating | its stored field; a trail's average rating is `src/fields/`'s (`starsValue.ts`) |
| Weather | only its stored field |
| Description | only its stored field |
| People | its named-links pair, `companions`: the names repository (`src/data/namedLinks/`) for the known names, the links each activity is read with (`src/data/db/activitiesRepository.ts`), and the company the recording session carries, names kept in its row (`company`), picked on the start sheet and changed from the title line's pencil, which the save form opens with (`sessionFields`, `src/recording/mapRecording.ts`) and Ahead's moving times follow |
| Tags | its named-links pair, `tags`, the same way as People |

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
  a pair's logged rename, merge and delete sit beside the names stores.

The feature-folder gate (`src/architecture/featureFolders.ts`, described in [`seams.md`](seams.md))
goes red on any other import, with the file, the file it imports and the way to go instead. It reads
production source, so tests are outside it.

## Two lists

| List | File | Holds | Read by |
|---|---|---|---|
| The feature list | `src/features/index.ts`, `FEATURES` | the declarations, in the Features page's order | everything that needs a feature: the Features page, the preferences store, the cards' sections (`src/card/sections.ts`), the field registry (`src/fields/`), and through it the data layer |
| The components list | `src/features/components.ts`, `COMPONENTS` | each folder's components file, by feature code | the screens that draw a feature's own component: the page route, the root layout (the page's title), the Features route (which rows open a page), the cards' sections (`featureSections`) and their long-press (which features have a page to open) |

`COMPONENTS` is typed `satisfies` its shape, never annotated with it, so each entry keeps what it
holds. The codes of the features with a page, `FeaturePageCode`, are derived from the entries that
have one, and `hasFeaturePage(code)` narrows a feature's code to them: Ahead, which has a section
and no page, gets no row that opens a page and no page at its address. `featureSections` is every
entry's sections, keyed by their codes.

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

## Sections

A detail card is, from top to bottom, its pip row, its **head**, its frame, the other sections in
order, the **Edit** line, and the nav row. The head is the one section the collapsed card shows. The
frame is the title row and the row under it, each card's own (`TrailInfoSheet`, `RecordingInfoSheet`,
`ActivityInfoSheet`), and never a section. The cards' part of it is in `src/card/`:

- **A declaration** (`section.ts`) is a code, unique among all sections, a name, a need and a head
  height. The name is what the card's editor calls it ("Elevation graph", "Who was there"), whatever the
  section draws as its own label, if any. The need is the fact its subject must have for the section to
  ever hold data, or none. The facts are a short list of names, `SubjectFact`, so a declaration states a
  need without importing a trail's or an activity's type. `headHeight` gives the fixed height the section
  has as the head from the phone's font scale, or is none when it cannot be it: the card rests on it, so
  it is known with nothing laid out.
- **The two sections of no feature**, Stats and the linked activities, are declared in the same shape
  in `sections.ts`, their components beside it. No switch removes them.
- **The subject** (`sectionProps.ts`): `SectionProps` is what a section's component is given, the
  card's subject, the elevation view of its route and what that card can do, one member per card;
  `cardSubject` reads from it the sport and the facts the resolver takes.
- **The layouts** (`sections.ts`): a card's `CardLayout` is its head, its other sections in order, and
  its hidden ones. It names every section the card can hold, each once, whatever the features turned off
  and the subject shown: that is what lets a section come back to its place. `defaultLayout` gives a
  card's defaults, below, the same for every sport and with nothing hidden; `cardLayout` gives the layout
  of a card for a sport, from the walker's choices or, where there is none, the defaults.
- **The resolver** (`sectionsToShow`, `sections.ts`) is pure: it takes a layout, the facts, the
  switches and the font scale, and gives the head with its height, or none, and the other sections. Out
  are the hidden ones, those whose feature is off and those whose need the subject does not meet. The head
  is the layout's when it is still in, otherwise the first section still in that can be one, taken out of
  the others; a hidden section is never it. A section that is only empty stays in, and draws its own empty
  state: nothing under the title, "No elevation yet" for the graph. `useCardSections` resolves a card's
  layout, from the stored choices, against the stored switches and the phone's font scale, and gives with
  them the hidden sections that would show (`hiddenToList`, by the resolver's own test), for the editor.
- **The rules of a change** (`changedLayout`, `layoutChanges.ts`) are pure: from a layout, what the
  resolver shows of it and the change, to the next layout, or the same one when the change is refused or
  changes nothing ([below](#arranging-a-card)).
- **`SectionSettings`** tells what it holds, by context, where the settings of a section are: its
  feature's own page or, with none, the Features page at the feature's row
  (`/settings/features?feature=<code>`); nowhere for a section of no feature. It reads the components list
  and the router, so that no section does.
- **`SettingsLongPress`** opens them on a long-press ([below](#the-long-press)).
- **`CardSection`** draws one section in its own error boundary, within its `SectionSettings`. A section
  that throws draws nothing and is logged (`section failed to render`, [`debug-log.md`](debug-log.md)),
  and is tried again when another subject is shown.
- **`CardSections`** draws those under the title for the three cards, as siblings the card spaces, so
  one that draws nothing leaves no gap, then the Edit line, there with no section too.

### Arranging a card

The walker's choices are the preferences store's `cardLayouts`, by sport and by card, persisted. A card on
its defaults has no entry: a change that lands on them removes it, as `resetCardLayout` does.
`changeCardLayout` takes the card's subject (`cardSubject`) and one change, and judges it by what the
resolver shows of that subject, since the walker acts on what they see:

| Change | Gives | Refused |
|---|---|---|
| `move` | the section at a place among those listed under the head; one not listed (its feature off, its need not met) keeps its index | above the head, past the last, the head itself |
| `hide` | the section out of the order, last of the hidden | the head shown |
| `show` | the section out of the hidden, last of the order | |
| `star` | the section as the head, the one it replaces leading the others | a section that cannot be a head, or is hidden |

A move, a hide or a star of a section that is not listed is refused too. When the head shown stands in for
the layout's own, which is out, a star puts the one shown first among the others and the layout's own after
it, and a move leaves the one shown at its index. Each change that changes something writes one `card layout
changed` line ([`debug-log.md`](debug-log.md)).

A stored layout is read by `readLayout` (`storedLayout.ts`), which never throws. A code no section has, a
section its card cannot hold, a duplicate and an entry of a wrong type are dropped. A section it does not
name, such as one a later version adds, comes in where the defaults have it: after the nearest section
before it there that is not hidden, or hidden if the defaults hide it. A head that is gone or cannot be one
gives its place to the first section that can, a hidden one only when no other can. An unknown sport or card
is dropped with its layout, and a layout that reads as the defaults is no entry.

### The editor

The Edit line turns everything under the head into the card's editor, `CardEditor`
(`src/card/CardEditor.tsx`), in the card's own scroll and starting at its top. The head stays drawn above
it, so it changes as soon as another section is starred. From top to bottom:

- what the changes apply to, the card and the sport's title form ("Editing the activity card for
  Running"; a trail's card names its intended sport), and **Done**;
- the head's row, with a full star and no eye: none when the card has no head;
- the shown sections, each with an eye that hides it, a handle it is dragged by and, if it can be a head,
  an empty star that makes it the head. A screen reader moves it from its name, by the actions "Move up"
  and "Move down", each offered only where it can go;
- under "Hidden", the hidden ones, dimmed, in the order they were hidden, with a crossed eye that shows
  them: no heading when there is none;
- "More features in Settings", which opens the Features page, and the reset of this card for this sport,
  which asks first and is greyed while the card is on its defaults.

It lists what the resolver lists, the empty sections included, each by the name its declaration gives: a
new section appears in it from its declaration alone. Each press, and each row dropped elsewhere than
where it was, is one change, above, stored at once.

The shown sections are a `ReorderList` (`src/reorder/ReorderList.tsx`), the one list of rows put in order
by dragging, which knows nothing of sections: it takes rows known by a code, each drawing its
`ReorderHandle`, and tells the new order. A cancelled drag tells nothing, by a patch to the library
([`native-patches.md`](native-patches.md)). The card gives it its own scroll by context
(`ReorderScrollContext`), which a row dragged near the edge moves.

Whether a card is being edited is in memory only (`useCardEditing`, `src/card/cardEditing.ts`), and belongs
to the subject the editor was opened on: another subject, sport or mode ends it. So do Done and back, the
card still open, and the card coming to rest collapsed. Going to the Features page leaves it as it is. The
Edit line reaches it by context (`useEditCard`), so the three cards pass nothing on.

### The long-press

A long-press on a feature's section opens the feature's settings, on the collapsed card and the open one, a
recording's included, and on the section's row in the editor, outside the buttons and the handle. The
card stays as it is, editor included. On Stats and on the linked activities it does nothing: they are of no
feature.

A section has it by wrapping the content it draws in `SettingsLongPress` (`src/card/SettingsLongPress.tsx`),
which takes what to open from the card by context. The section wraps it, and not the card, because the
wrapper is a view: round a section that draws nothing, it would leave a gap. So a section returns `null`
for nothing, outside the wrapper. `NamesSection` has it already.

It is a native gesture, like the scrub, the card's pull and the scroll: a finger that moves gives it up to
them. Once it opens the settings it rules out the scrub and the pull, so a finger still down does not move
the card left behind. Over the top of the head, under the pip row's touch target, a tap
is the pip row's and a hold is the section's.

### From the resolver to the Map

`useMapCard` (`src/map/useMapCard.tsx`) makes the card of what the Map shows: its head, its details, or
the editor in their place, and its resting position, `sheetRest` of the head's fixed height, which the
card, the map's controls and the camera all read. With no head, the card rests on its pip row alone. The
map card (`src/map/MapInfoSheet.tsx`) draws the head: one that throws leaves its place blank, and the
card does not move. The pip row's touch target reaches down over the head's top: a section that answers a
touch as it lands asks how far with `useCoveredTop` (`src/card/coveredTop.ts`).

**How a head crops.** A section draws one form, its full one, whose top is what the collapsed card
shows. The card lays it out whole and clips it to its fixed height at rest; pulling the card up uncovers
the rest, down to the nav row's top edge, and the details start under the full form. Only the open
height reads the full form's layout (`sheetSnapPoints`). What this asks of a section that can be the
head and grows:

- **Its fixed height is worked out, never measured**, in a leaf beside the component, which the
  declaration imports: `metricsFirstRowHeight` (`src/components/metricsGeometry.ts`) for Stats,
  `aheadLinesHeight` (`src/features/ahead/aheadGeometry.ts`) for the ahead lines, both of them. Its
  texts declare their `lineHeight`, which follows the font scale as the font does; an icon does not. The
  component's styles take their sizes from the same leaf. Android 14 and later scale large text less
  than the font scale says, which JS cannot read: at the largest font sizes the fixed height is then a
  few dp more than the lines.
- **A line that wraps pushes what follows out of the crop**: nothing the section draws beside the text
  (an icon) may be centred on the lines together.
- **It draws no surface of its own**, which the crop would cut across: the collapsed card is
  translucent.
- **It keeps what is cropped from a screen reader.** `useCroppedAccessibility`
  (`src/card/partShown.ts`) gives each row of Stats its `importantForAccessibility`, by its index: those
  past the first are out of the accessibility tree until the card is open. The ahead lines need none:
  the collapsed card has room for both.

`usePartShown`, beside it, tells a section how much of its part of the card is on the screen: `none`,
`top` (the head of the collapsed card) or `whole`. A section that costs a read does it only while it is
seen: the ahead lines read the Personal curve, the Companion curves and the Form unless it is `none`.

| Section | Code | Feature | Needs | Can be the head |
|---|---|---|---|---|
| Elevation graph | `elevation-graph` | Elevation | `elevation`: a route with elevations, or a recording with no trail | yes, 62 dp |
| Stats | `stats` | none | `metrics`: a trail or a saved activity | yes, its first row of tiles |
| Ahead lines | `ahead` | Ahead | `trail-ahead`: a recording along a trail with elevation | yes, its two lines |
| Description | `description` | Description | nothing | no |
| Who was there | `people` | People | `saved-activity` | no |
| Tags | `tags` | Tags | `saved-activity` | no |
| Linked activities | `linked-activities` | none | `family`: a trail, or a saved activity with a linked trail | no |

The defaults:

| Card | Head | Under the title |
|---|---|---|
| Trail | elevation graph | Stats, description, linked activities |
| Recording | elevation graph | ahead lines, description |
| Activity | elevation graph | Stats, description, who was there, tags, linked activities |

Description is one section on the three cards, so its switch hides a trail's description too, on the
trail's card and while recording along it.

## The page route

One route shows every feature's page: `app/settings/[feature].tsx`, at `/settings/<code>`.
`featurePage(code)` in the components list resolves a code to the feature's page, its feature and
its title, the feature's name; the route draws the page with its feature, and the root layout
(`app/_layout.tsx`) titles the screen from the same function, so the title shows from the first
frame. An unknown code, or a feature without a page, shows "This page does not exist" with the
header's back. The Features route (`app/settings/features.tsx`) hands its `FeatureList` `hasFeaturePage`,
which rows open a page, and an opener typed by `FeaturePageCode`; a page opens whether its feature
is on or off. The route's address may name a feature to show, `/settings/features?feature=<code>`: the list
scrolls to its row once it is laid out, and stays at its top for none or a code no feature has. A new page
touches nothing under `app/`.

## What stays shared

What several features use lives outside every feature folder:

- the names kind, which a feature stored as names takes given its pair or its field: the names input
  (`src/namedChoices/NamesInput.tsx`), its "+" and its box labelled by the field's noun ("Add a
  companion", "New companion"), asked under the field's label on the save form, which holds which
  field's box is open, one at a time, and under "Who is coming" on the sport sheet,
  at the start and from the title line's pencil (`src/recording/SportSheet.tsx`), where the box is the sheet's own input; on
  the save form alone, a long-press on a chip renames its name (`ChipRename`, `src/namedChoices/ChipRename.tsx`): a stored one
  in its pair at once, through the sheet and the merge question the pair's page uses
  (`StoredNameRename`), one not stored yet in the form's selection alone; the card's section of a links field (`NamesSection`,
  `src/card/NamesSection.tsx`), which reads the field's names from the card's subject in the section's props and draws them
  under its label with `LabelledNames` (`src/card/LabelledNames.tsx`), and nothing when there is
  none; the page of a pair's names (`PairNamesPage`, `src/namedChoices/PairNamesPage.tsx`), given the
  feature, the pair and the empty message, which wires the pair's names, their counts and its logged
  changes to the names kit's page (`NamesPage`); and the rest of the names kit (`src/namedChoices/`);
- the enum field and its controls: `src/components/enumField.ts`, `EnumSelector` and
  `src/fields/enumValue.ts`;
- the stars kind: `StarsInput` and `src/fields/starsValue.ts`;
- the tap rule of a choice, a tap on the value chosen clearing it (`src/components/afterTap.ts`):
  `StarsInput` and an `optional` `EnumSelector` (the save form's enum fields) both follow it;
- the badge: its data and the helper per display kind that makes one (`src/fields/badge.ts`, an
  enum value's `enumBadge`, a rating's `starsBadge` and a trail's average rating's
  `averageStarsBadge`), and `BadgeText`, which the card's badge row and `EntitySummary` draw;
- the stores (`src/store/`), among them the names stores: one factory gives a named-links pair's
  store, and `NAMES_STORES` (`src/store/namesStore.ts`) holds them by pair code, typed so that a pair
  without its store does not compile. The logged rename, merge and delete of a pair's names
  (`loggedNameChanges`, `src/store/loggedNameChanges.ts`), which a feature's page and a names input take, the uses registry (`src/store/namedUses.ts`), which a names input reads its pair's store
  through, and the launch loader (`src/store/loadStoresAtLaunch.ts`), which loads every pair's store
  with the others, all read that record; the log lines name the names by the field's noun;
- the names repository, one interface given its pair (`src/data/namedLinks/`,
  `src/data/db/namesRepository.ts`), inside the database seam, over the link operations
  (`src/data/db/namedLinks.ts`), and the two functions of the schema that declare a names table and
  its join table (`namesTable` and `linksTable`, `src/data/db/schema.ts`).

## What a new feature touches

By its shape. Removing a feature undoes its row.

| Shape | Touches |
|---|---|
| Reuses an existing kind, stored in a column (Weather) | its folder; a line in `FEATURES`; its column on `activities` in `src/data/db/schema.ts`; a generated migration |
| Needs a new kind of input or display (Rating's stars) | the above; the kind's member in `src/fields/field.ts`, under its column type (a new column type is a `ColumnTypes` entry and its own member, as `integer` is); reading and writing it (`readValue` in `src/fields/storedFields.ts`); the kind's shared component; the save form's kind switch (`fieldControl` in `src/activities/ActivityForm.tsx`, `enteredValue` in `src/fields/fields.ts`); the card's kind switch (`activityShows` in `src/fields/fields.ts`) and the badge helper of its display kind in `src/fields/badge.ts`; if a trail shows it of its family, a case in what a trail shows (`trailShows` in `src/fields/fields.ts`) and the display kind's badge helper for a trail |
| Stored as names (Tags) | its folder, its links field declaring its pair, its noun and its row's word or none; a line in `FEATURES`; its names and links tables in the schema, each made by its function, and a migration; its named-links pair (`NAMED_LINKS_PAIRS` in `src/data/db/namedLinks.ts`); its store in `NAMES_STORES`, made by the factory. tsc refuses a pair missing from either record. The repository, the logged changes, the uses registry, the launch loader and the names input take the pair as they are. To have a page, its page is `PairNamesPage` with its pair and its empty message; to show on the card, a section (below) is `NamesSection` with its field and its icon, as People's are. The device-check toolkit: a `record save` option filling its code in `names` (`tools/device-check/writeCommands.ts`); the cross-check test (`tools/device-check/__tests__/appCrossCheck.test.ts`) goes red when it is missing |
| Has its own settings (Elevation's smoothing) | the above for its shape; its values in the preferences store (`src/settings/preferencesStore.ts`), persisted only if they must survive a restart; its page (below), where they are set, never the Settings home |
| Has a page | the above for its shape; the component in its folder; its folder's `components.ts`; a line in `COMPONENTS` |
| Has a section (the ahead lines) | the above for its shape; the section in its declaration's `sections`, its name there being all the card's editor needs to list it; the component in its folder, taking `SectionProps`, its content wrapped in `SettingsLongPress` and nothing around an empty state that draws nothing; its folder's `components.ts`; a line in `COMPONENTS`; its place in the default layouts (`LAYOUTS` in `src/card/sections.ts`), which is also where it comes in on a card the walker arranged; if it can be a head, its height in the declaration and its crop (above). A need no fact states yet is a `SubjectFact` and its case in `cardSubject`. No card's own file |

## Adding Weather, step by step

Weather (T-157) is a choice among five values, off at the start, asked with the chips and shown as a
badge: an enum column field, the shape effort already has.

1. **Its declaration**, `src/features/weather/weather.ts`, built as `effort/effort.ts` is: the codes,
   an `EnumField` (name, values, and a label, a colour from the theme's roles and a chip icon per
   value), wrapped by `someEnumField` for the field's input and display. Rain and wind have roles of
   their own in `src/theme/colors.ts`; the other values read shared ones.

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
     sections: [],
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
