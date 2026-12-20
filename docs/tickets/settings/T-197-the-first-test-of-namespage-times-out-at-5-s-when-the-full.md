---
category: tests
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-19
from: activity-tags
blocked_by: []
---
# T-197: a suite's first test can pass Jest's 5 s limit when the machine is loaded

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

## Triage (2026-12-20)

**Did not reproduce.** Three full runs of the suite on `master`'s code, the machine's load between 9 and 17
(8 cores, other sessions at work), the last one on an empty Jest cache:

| Run | Suite time | NamesPage's first test |
| --- | --- | --- |
| warm cache | 315 s | 34 ms |
| empty cache | 403 s | 358 ms |
| the file alone, empty cache | 14 s | 66 ms |

No test failed. So nothing is wrong with that test: on 2026-12-19 it was the one that paid a cold start at a bad
moment. The risk is the general one, and other files are nearer the limit: on the empty-cache run the first test
of `checkCopy.test.ts` took 4.1 s and the first of `MapCardSections.test.tsx` 2.0 s. The toolkit's long tests
(up to 57 s) already set their own limit. Jest's config sets none, so the default of 5 s holds for the rest.

The owner ruled, 2026-12-20: raise the limit for every test.

## Brief

**Summary:** no test fails `npm run verify` only because its file started cold on a loaded machine.

**Current behaviour:** every test without a limit of its own has Jest's default 5 s. The first test of a file
pays what the file loads lazily, which under several agents' parallel runs has gone over once, and reaches
4.1 s on an empty cache.

**Desired behaviour:**
- One limit for all tests, set in Jest's config, high enough for a cold start under load, with a line beside it
  saying what it is for.
- A test that sets its own limit keeps it.
- A test that hangs still fails, at the new limit.

**Key interfaces:**
- The `jest` block of `package.json`

**Acceptance criteria:**
- [ ] Jest's config sets the limit, and its reason is written beside it or in the testing docs
- [ ] The tests that set their own limit are unchanged
- [ ] `npm run verify` green

**Out of scope:**
- Making a cold start faster, and limiting how many agents run the suite at once
- A report of slow tests
