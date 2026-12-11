# Plan: feature-folders

Spec: `spec.md` (closes T-177).

## Tasks

1. **01** a gate keeps the data layer from loading any UI. Blocked by nothing.
2. **02** every feature's declaration, storage and labels live in its own folder. Blocked by 01.
3. **03** People's own code lives in its folder, and a feature's page is shown by one route. Blocked by 02.
4. **04** the architecture docs say how a feature is built and added. Blocked by 03.
5. **05** final check on the phone (`final_check: true`). Blocked by 01 to 04.

## Why this cut

- **01 is the prefactor.** The gate is green on today's tree, so it lands alone and every move after
  it is made under it: the risk of this work is a storage file that drags a screen into the data
  layer, and the gate makes that red at the first wrong import.
- **02 is one move, not batches.** About twenty files import the registry; that is not a blast radius
  that needs expand and contract. The three lists turn into folders and two lists in one go, the
  registry tests moved with them prove nothing changed, and verify stays green at the end of the
  Task.
- **03 is kept apart** because it changes a route and moves a store: the only part that touches
  navigation, so the only part with a runtime failure mode (an unknown page code).
- **04 follows the code**, so the worked example names what exists.
- **No device work before 05**, per the project's final-check rule.

## User checks

On the phone, after the final check's agent run, with the app updated over the existing data:

- Save an outing with effort, a description and two companions: they show on its card and list row as before.
- Open Settings → Features: eight features, the switches you had set are as you left them, People opens "People".
- On the People page: rename, merge and delete a companion as before.
