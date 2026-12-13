---
category: refactor
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-12-13
from: T-177
blocked_by: []
---
# T-182: the elevation computation has one door, and a feature never reaches into another feature's folder

Owner, 2026-12-13, after T-177 put each feature in its own folder: a feature's computations must not
seep through the app. Settled in conversation:

- **A switch hides a feature's outputs; it never stops a computation.** With Elevation off, the map
  still colours the route by slope, Ahead's moving time still reads slopes, Kcal (T-163) still reads
  each step's slope.
- **A computation shared by several features lives in a domain module with one door**, not in one
  feature's folder: the moving time mixes slopes, the walker's history and the sport, so it belongs
  to no single feature (the owner's first preference was everything elevation-related in
  `features/elevation`; this argument settled it).
- **A computation used by one feature lives in its folder; the second feature that needs it moves it
  to a shared domain module** (the project's second-instance rule).
- **A feature uses another feature's data (through the shared stores and data layer) or its switch
  (through the feature list), never its folder.**

Found in the code (2026-12-13): `src/elevation/` holds the computation (profile, slope, the hiking
formula, route display, the trail ahead and progress) and also UI: the graph component and its
graph-only geometry, the route-colouring hook (used by the map's canvas), and the scrub store (shared
by the graph and the map's scrub marker). Outside it, 13 imports reach 10 of its files directly. The
recording task, which runs with no screen, imports elevation code, so a door that re-exported the UI
would turn the headless gate red.

## Brief

**Summary:** `src/elevation/` becomes a computation module with a single public entry, its UI moves
to its users, and a gate keeps every feature folder closed to the rest of the app but the two lists.

**Current behaviour:** consumers import any file of `src/elevation/`; the elevation graph, the
route-colouring hook and the scrub store live there beside the computation; nothing stops a file
from importing a feature's folder directly.

**Desired behaviour:**

- `src/elevation/` holds computation only, imported through its one entry, which the module-entry
  gate holds as it holds the debug log. Nothing in it is a component, a hook or a store.
- The elevation graph and its graph-only helpers move to the Elevation feature's folder, as the
  component its section will be in T-160. The route-colouring hook moves to the map, its user. The
  scrub store joins the shared stores.
- A gate: outside `src/features/<code>/`, no file imports a file of that folder, except the feature
  list and the components list (and the folder's own tests). A declaration importing another
  declaration's types goes through the feature list's exports or the shared type leaves.
- The features doc gains the rules above and a map from each feature to the domain module its
  outputs are built from (Elevation and Ahead: elevation; Pace and Time: recording; People: the
  companions data).
- Behaviour unchanged; no migration.

**Key interfaces:**
- `src/architecture/moduleEntries.ts`: one entry more, `src/elevation`
- The headless gate: green, the recording task reaching elevation's computation only
- A new feature-folder rule beside the module entries, with its fixtures

**Acceptance criteria:**
- [ ] Every import of elevation code from outside it goes through its entry, and the module-entry gate is red on a fixture importing one of its files directly
- [ ] No file of `src/elevation/` is a component, a hook or a store
- [ ] The elevation graph renders from the Elevation feature's folder, unchanged on the cards
- [ ] The headless gate, the data layer's gate and the cycle gate are green
- [ ] The feature-folder gate is green on the tree and red on a fixture importing `src/features/people/` from a screen
- [ ] The features doc states the four rules and the feature-to-domain map
- [ ] `npm run verify` is green
- [ ] Device: the elevation graph, the route's slope colouring and the scrub marker behave as before

**Out of scope:**
- The graph as a section of the card: T-160
- Doors for the other domain modules (recording, map): when a second consumer needs them
