---
status: done
blocked_by: [01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11]
---
# 12: the branch holds what master holds

**What to build:** `master` (`0e904077`) merged into the work's branch, so that the phone is checked once, on
what will land. The owner's database already holds migration `0015_tags`, which only `master` has: without it
`recover` refuses every copy of it.

- [x] `master` is an ancestor of the branch, and no conflict marker is left
- [x] Everything `master` gained since `5f94aba` still works as it does there, its tests included
- [x] What `master` added to the app's hooks and the toolkit follows this work's rules: a hook that writes is sent
  and answered only on the copy, and no refusal this work removed is back
- [x] `recover` reads a copy at migration `0015`, and an activity it adds keeps its tags as it keeps its companions
- [x] A build without the check hooks holds none of this work's code, the hooks' new parts included
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, decided by the agent: `master` is merged in before the final check, not after it. 15 files conflict,
  most of them in the code the check is about, so a check made before would have to be made again. To undo:
  `git reset --hard` to the commit before the merge.
- 2026-12-19, decided by the agent: a blank tag is refused by `record-save`, as a blank companion is. To undo: the
  `isName` test of `givenNames` in `src/checkHooks/hooks.ts`.
- 2026-12-19, decided by the agent: the branch now holds `master`'s commits and is not squashed at the Close-out;
  `git merge --squash` still lands it as one commit.
