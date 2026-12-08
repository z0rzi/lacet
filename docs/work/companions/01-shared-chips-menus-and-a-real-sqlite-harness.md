---
status: open
blocked_by: []
---
# 01: the chip body and the actions-menu hook are shared, and the repository runs on a real SQLite in Jest

**What to build:** nothing changes to the eye. Four prefactors turn the rest of the work into
adding: a chip's look is drawn by one chip body that `EnumChip` uses; the activities' and trails'
actions-menu hooks share one state hook, ready for the page of names; the activities store's
`publishTrailDeleted` is renamed for what it does; and the migration replay becomes a test helper
that also gives drizzle's expo-sqlite driver a `node:sqlite` database, so a repository's real code
runs in Jest. The spec's "Existing shape" and "Testing Decisions" hold the decisions.

- [ ] A chip body draws a chip from a label, an optional icon, a colour, a selected state and a press, taking `accessibilityState` as the chip does today; `EnumChip` renders through it, and the effort, sport and trail-form chip tests pass unchanged
- [ ] `useActivityActionsMenu` and `useTrailActionsMenu` share one state hook for the menu's target and anchor; their behaviour and tests are unchanged
- [ ] The activities store's republish has a name that does not name trails, its comment says what it does, and the trails store's delete calls it
- [ ] The migration replay is a test helper inside the persistence seam's tests; the migration test uses it and passes as before
- [ ] A test adapter gives drizzle's expo-sqlite driver `prepareSync`, `executeSync` and `executeForRawResultSync` over `node:sqlite`, on a database the helper migrated; a comment there says the test database opens with foreign keys on where the phone's are off, and why it does not matter while the schema declares none
- [ ] One existing repository behaviour, saving an activity from a session, is proven on that real database: the activity is stored and the session and its points are gone; a save that throws inside its transaction stores nothing
- [ ] `npm run verify` is green, the architecture gates included
