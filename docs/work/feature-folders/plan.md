# Plan: feature-folders

Spec: `spec.md` (closes T-177), revised after `/challenge-plan`.

## Tasks

1. **01** the data layer's gate, on the headless gate's walk. Blocked by nothing.
2. **02** every feature is a declaration in its own folder, the registry generic. Blocked by 01.
3. **03** a feature's components live in its folder, and its page is shown by one route. Blocked by 02.
4. **04** the architecture docs say how a feature is built and added. Blocked by 03.
5. **05** final check on the phone (`final_check: true`). Blocked by 01 to 04.

## Why this cut

- **01 is the prefactor.** The gate is green on today's tree, so it lands alone and every move after
  it is made under it. The risk of this work is a declaration that drags a component, a store or the
  database client into whoever reads the feature list; the gate makes that red at the first wrong
  import, and 02's no-mocks criterion makes the test runner say the same.
- **02 is one move, not batches.** About twenty files import the registry; not a blast radius that
  needs expand and contract. The three lists become declarations in one go, and the moved tests
  prove nothing changed.
- **03 is kept apart** because it adds the components list and changes a route: the only part with a
  runtime failure mode (an unknown page code) and the only one touching navigation and typed routes.
- **04 follows the code**, so the worked example names what exists.
- **No device work before 05**, per the project's final-check rule. 05 starts on the old build, so
  the switch and data checks can fail.

## User checks

Before updating, on the build installed now:

- Turn Description off; save an activity with effort, a description and two companions; note the counts of activities and companions; screenshot that activity's card and list row, and the Features page.

After the update:

- That activity looks as on the screenshots; the counts match; Description is still off.
- Settings → Features: eight features; People opens "People".
- On the People page: rename, merge and delete a companion as before.
