---
status: open
blocked_by: []
---
# 01: every migration is replayed over real rows in Jest

**What to build:** a test that opens an in-memory SQLite database with Node's built-in engine
(`node:sqlite`), replays the app's migrations from 0000 to the newest in the journal's order, and
proves the stored data comes through. It is the harness Task 03's table rebuild and T-157 to T-159
land on. No app code changes; the spec's "The migration harness" and "Testing Decisions" hold the
decisions.

- [ ] A test replays every migration the journal lists, read from the same journal and SQL files the app's migrator bundles, into an in-memory `node:sqlite` database, and fails when a statement fails
- [ ] Fixture rows are inserted partway, once their tables exist: several activities (with and without comments, null and non-null optional columns, a geometry of several segments, one linked to a trail), a trail, a recording session with points
- [ ] After the last migration every fixture activity is read back with every column equal to what was inserted, its geometry included, and the count of activities is unchanged
- [ ] The migrated tables have the columns the schema declares, with their types and nullability, and the test fails when a column is added to the schema with no migration
- [ ] The harness lives with the database's tests and the `seams` gate stays green
- [ ] CI's Node is 22.13 or later, so `node:sqlite` loads there without a flag
- [ ] `npm run verify` is green
