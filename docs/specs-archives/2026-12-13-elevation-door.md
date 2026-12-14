---
date: 2026-12-13
closes: [T-182]
---
# The elevation computation has one door, and a feature's folder is closed

From T-182 (owner, 2026-12-13), filed after T-177 gave each feature its own folder; the test seams,
the place of the companion changes and the base agreed the same day. Terms are the glossary's:
**Feature**, **Section**, **Head**, **Card**, **Companion**, **Slope band**, **Moving time**.

## Problem Statement

T-177 put each feature in a folder of its own, but nothing keeps the rest of the app out of it, and
the computations features are built from have no boundary either.

The elevation module holds two things at once: the computation (the profile, the slope bands, the
hiking formula, the trail ahead and the progress along it) and UI (the elevation graph and its
graph-only geometry, the hook that colours the route, the store that carries the scrubbed point to
the map). Its users import any of its files: 15 imports from the map, the recording and the trails.
The recording task, which runs with no screen, reads the hiking formula from the same directory as a
gesture-driven SVG component, and only the habit of importing one precise file keeps the two apart.

The check hooks already reach into two feature folders, effort's and People's. Every feature to come
(sections, figures, kcal, splits) would add its own shortcuts, and the folders would stop meaning
anything.

## Solution

The elevation module becomes computation only, behind one public entry. Its UI goes to its users: the
elevation graph to the Elevation feature's folder, the route's colouring to the map, the scrubbed
point to the shared stores.

A feature's folder becomes closed: only the feature list and the components list import from it.
The map card draws the elevation graph through the components list, as it will draw sections in
T-160.

Two static gates hold both lines, and the features doc states the rules a future feature follows.
Nothing the walker sees changes, and nothing stored changes.

## User Stories

1. As the owner, I want a feature's computations kept out of the rest of the app, so that features stay independent as they multiply.
2. As the owner, I want a feature's switch to hide what the feature shows and never stop a computation, so that turning Elevation off does not break the route's slope colours or the moving time.
3. As the owner, I want a computation several features share to live in a module of its own with one door, so that no feature owns what another needs.
4. As an agent, I want one public entry to the elevation computation, so that I know what is offered and can split or rename the files behind it.
5. As an agent, I want a gate that goes red when a file reaches past that entry, so that the door stays the only way in.
6. As an agent, I want the elevation module free of components, hooks and stores, so that the recording task can load its entry with no screen.
7. As an agent, I want a gate to refuse React or a store library in that module, so that the UI does not come back one file at a time.
8. As an agent building T-160, I want the elevation graph and its fixed height in the Elevation feature's folder, so that making it a section is a change of declaration, not a move.
9. As an agent building T-160, I want the card's resting height computed from a height it is given, so that a head of another height needs no new branch.
10. As an agent building T-144, I want the hiking formula and the trail ahead behind the elevation entry, so that the Personal curve lands beside them with a clear public surface.
11. As an agent building T-174, I want the rule that says where shared computation lives, so that the companion factors do not end up in People's folder.
12. As an agent building T-163, I want kcal to read each step's slope from the elevation entry whatever Elevation's switch says, so that one feature's switch never changes another's figure.
13. As an agent building T-133, I want the route's colouring in the map, so that colouring by speed is one more choice where the route is drawn.
14. As an agent, I want a gate that goes red when a screen imports a feature's folder, so that the two lists stay the only way to a feature.
15. As an agent, I want that gate's report to name the file, the folder and the way to go instead, so that I fix the import and not the gate.
16. As an agent, I want the companion rename, merge and delete in shared code, so that the People page and the check hooks use one logged version of each.
17. As an agent, I want effort's codes offered by the feature list, so that code that needs a feature's codes never opens its folder.
18. As an agent, I want the features doc to state the rules and to map each feature to the module its outputs are built from, so that I find a computation from the feature that shows it.
19. As an agent, I want the docs and open Tickets that cite a moved file to name its new place, so that the next reader is not sent to a missing file.
20. As the walker, I want the elevation graph, its labels, its colours, its puck and its scrub tooltip to look and behave exactly as before, so that a reorganisation of the code costs me nothing.
21. As the walker, I want the route coloured by slope as before, so that the map still reads at a glance.
22. As the walker, I want the marker on the map to follow my finger on the graph as before, so that I can find a climb on the map.
23. As the walker recording an outing, I want the ahead lines and the moving time unchanged, so that I can keep trusting them.
24. As an agent running a device check, I want the hooks that read effort and delete a companion to keep their commands and results, so that existing check plans run unchanged.

## Implementation Decisions

### The rules (owner, 2026-12-13)

1. A switch hides a feature's outputs; it never stops a computation.
2. A computation several features share lives in a domain module with one door, never in one
   feature's folder. The moving time mixes slopes, the walker's history and the sport: it belongs to
   no single feature.
3. A computation one feature uses lives in its folder; the second user moves it to a shared module.
4. A feature uses another feature's data, through the shared stores and the data layer, or its
   switch, through the feature list. Never its folder.

### What the elevation module keeps

- The profile and its sampling, the smoothing and the slope bands, the split of a profile by band
  and the slope runs of a route, the hiking formula, the route display, the trail ahead, the
  progress along a trail.
- The colour of a slope band stays too. It is a pure mapping from a band to a theme colour, loading
  nothing at runtime, and the graph and the route share it: one owner is what keeps them from
  disagreeing.
- **One entry**, the module's index, which exports by name what outside code uses and nothing more.
  Files inside the module import each other directly, never the entry.
- It depends on no map module: the only such import today is the route colouring's, which leaves.

### Where its UI goes

- **The elevation graph and its graph-only helpers** (the plot's projection and paths, the axis and
  its labels' layout, the band's line style, the graph's look, its fixed height and its touch rule)
  go to the Elevation feature's folder, beside its declaration. The declaration does not import
  them.
- **The route's colouring**, the pure derivation and its hook, goes to the map, its one user. It
  produces the map port's coloured lines.
- **The scrub store** joins the shared stores: the graph writes it, the map's scrub marker reads it.

### How the card draws the graph

- The Elevation feature gets a components file, which gathers the graph and its fixed height. The
  components list gets its line, and the map card takes both from there.
- A feature's components no longer always hold a page: the page becomes optional in their shape. The
  codes of the features with a page are derived from the entries that have one, so Elevation gets no
  row that opens a page and no page at its address, and the type stays as narrow as today.
- The card's resting height is computed from the graph's height it is given, none when no graph is
  shown, where it was computed from a yes or no and a constant of the graph's. The pure sizing
  functions then import no feature and load no component in their tests.
- The graph's props do not change. No general shape for a section is defined here: T-160 does that.

### The feature-folder gate

- Outside a feature's own folder, no file imports a file of that folder, except the feature list and
  the components list. Type imports count. One feature importing another's folder is a violation like
  any other.
- It is a rule of its own beside the module entries, on the shared scan and import resolution. It
  has no exemption mechanism. Like the other gates it reads production source, so tests are outside
  it.
- The shared files at the root of the features directory (the declaration shape, the two lists) are
  in no feature's folder and stay open.
- **What two declarations share goes to a shared type leaf.** T-182 also allowed going through the
  feature list; a declaration importing the list closes a cycle, which the cycle gate refuses. The
  list's exports are for code that is not a feature's. No declaration imports another today.

### What the gate finds today

- **The check hooks read effort's codes and type**: the feature list exports them.
- **The check hooks delete a companion through People's folder**: the three logged changes (rename,
  merge, delete) move beside the companions store, where the People page and the hooks both take
  them. The check hooks are their second user, so rule 3 applies. This reverses the feature-folders
  spec, which kept them in People's folder as its own.

### The elevation gate

- The module-entry gate gets one entry more, the elevation module, with its reason.
- The import rules get two lines: nothing in the elevation module imports React or the store
  library. With the headless gate, which refuses a component file in what the recording task loads,
  that holds "no component, no hook, no store" without a new gate.
- The headless gate is unchanged. The recording task now loads the whole entry where it loaded one
  file, so the gate covers the whole computation.

### What does not change

- The database, the persisted preferences, every command and result of the check hooks, every
  figure, string and colour.
- The unused-export exemptions follow the files they name. None is added to get through the move,
  except where a moved file already had one.

### Documentation

- The features doc: the four rules, the closed folder and its gate, the components file without a
  page, the companion changes among what is shared, and a map from each feature to the module its
  outputs are built from (Elevation and Ahead: elevation; Pace and Time: recording; People: the
  companions data). Every feature in the list has a row, one whose output is only its stored field
  saying so.
- The seams doc: the module entry, the feature-folder gate among the sibling gates.
- The docs and open Tickets that cite a moved file as a current place name the new one (T-133 for
  the route's colouring). Dated reports and archived specs stay as written.

## Testing Decisions

A good test here states behaviour through the public functions, or, for a gate, what it says about a
set of files. None asserts which file holds what, save the gates, whose subject is the import graph.

- **The module-entry gate** (existing): green on the tree with the elevation module registered; red
  on a fixture importing one of its files directly.
- **The feature-folder gate** (new, with the architecture gates; prior art: the module-entry gate's
  tests): green on the tree; red on a fixture screen importing People's folder, on a type-only
  import, and on one feature importing another's folder; green for the two lists, for files of one
  folder importing each other, and for the shared files at the features directory's root.
- **The import rules** (existing): red on a fixture of the elevation module importing React, and on
  one importing the store library.
- **The headless gate, the data layer's gate, the cycle gate** (existing): green, their rules
  untouched.
- **Moved with their code, every behaviour kept**: the tests of the graph's helpers, the route's
  colouring, the scrub store and the companion changes.
- **Rewritten in form only**: the card's sizing tests give a graph height where they gave a yes or
  no, with the same expected heights.
- **The components list**: Elevation's entry gives the graph and its height; People is still the one
  feature with a page; Elevation's code opens none.
- `npm run verify` green.

Rendering is checked on the phone, once, in the work's final check, against screenshots taken on the
build installed before: the graph on the trail, activity and recording cards, the route's slope
colours, the scrub tooltip and its marker on the map.

The check only the user can do: the feel of the scrub, the marker following the finger with no lag
and a vertical drag on the graph still moving the card.

## Existing shape

- **The debug log** is the precedent for the door: a module with one index, held by the module-entry
  gate. Reused as it is, one entry more.
- **People's components file and the components list** are the precedent for a feature's component
  reaching a screen. Reused; the page becomes optional, since Elevation is the first feature with a
  component and no page.
- **The module-entry gate** is the precedent for the feature-folder gate. They share the scan and
  the import resolution. The rule itself is not forced into the module entries: there a module has
  one public file for everyone, here a folder has none and two named importers.
- **The deletes of an activity and of a trail** are the siblings of the companion changes: logged
  actions in shared code, used by a screen and by the check hooks.
- Nothing is copied: every file moves, none is duplicated.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| A route with no elevation, or too short to plot | No graph, the card rests on its pip row, the route is a plain line, as today | — |
| The scrub is interrupted (the gesture is cancelled) | The tooltip and the marker go, as today | — |
| The graph throws while rendering | The root error boundary, as today; T-160 gives each section its own | Relaunch |
| A link to Elevation's page, which does not exist | "This page does not exist" with the header's back, as today | Back |
| A component, hook or store added to the elevation module | The import rules or the headless gate go red at verify, naming the file | Put it in the feature's folder, the map or the shared stores |
| A file reaching past the elevation entry or into a feature's folder | The gate goes red at verify, naming the file and the target | Go through the entry or a list, or move what is shared |

Offline and permissions: nothing here reads the network or asks for a permission.

## Out of Scope

- The graph as a section of the card, its place and its empty state: T-160.
- Hiding the graph with Elevation's switch: T-160, where Elevation gets an output to hide.
- Doors for the other domain modules (recording, map): when a second consumer needs them.
- Colouring the route by speed: T-133.
- Triage of the unused-export exemptions: T-102.

## Further Notes

- The owner's first preference was everything about elevation in the Elevation feature's folder. The
  moving time settled it: it mixes slopes, history and the sport, so it has no single feature to
  live in.
- Rejected: an exemption for the check hooks in the feature-folder gate. It would leave two kinds of
  caller allowed into a folder, and the companion changes have two users anyway.
- `rating-and-weather` is not on master yet and touches the feature list, the features doc and the
  unused-export exemptions. This work is built once it has landed, on a branch rebased onto it.
