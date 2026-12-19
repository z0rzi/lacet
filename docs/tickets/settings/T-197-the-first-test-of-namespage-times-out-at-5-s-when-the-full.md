---
category: tests
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-12-19
from: activity-tags
blocked_by: []
---
# T-197: the first test of NamesPage times out at 5 s when the full suite runs

Seen on 2026-12-19, in the baseline `npm run verify` of the activity-tags run, on `feat/T-159` at
`ab0c44b` (no code change since `master` at `3f30981`).

`src/namedChoices/__tests__/NamesPage.test.tsx`, the test "a tap on a row or on its ⋮ opens the menu
with Rename and Delete" (the file's first test), failed with "Exceeded timeout of 5000 ms for a
test". The suite took 119 s in the full run; alone (`./node_modules/.bin/jest
src/namedChoices/__tests__/NamesPage.test.tsx`) it passes, all 16 tests, in 15 s. The other 242
suites passed.

To reproduce: `npm run verify` from the repo root on a loaded machine. The first test of the file
pays the cold render of the page, which under the full suite's parallel load goes over jest's
default 5 s.
