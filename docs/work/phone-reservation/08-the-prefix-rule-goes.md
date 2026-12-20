---
status: done
blocked_by: [06, 07]
---
# 08: agents change anything on the copy, nothing off it

**What to build:** The `DEVCHECK ` rule goes from the app and the toolkit. Every write hook asks one thing: is the app on the
copy. Agents import, record, rename and delete under any name there, the owner's items included.

- [x] Every write hook is refused on the owner's side whatever the name, and runs on the copy whatever the name
- [x] The recording hooks act on any recording of the copy
- [x] `tap` no longer refuses the delete, merge and rename dialogs
- [x] `route`, `import-gpx` and `record save` keep the name given; the files staged in Downloads keep their prefix and are all deleted by `release`
- [x] The hook that deletes every prefixed item is gone, and `list` gives each item's id without the owner's names leaving the app
- [x] No code of the app or the toolkit tests a name for the prefix, the staged files aside
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, from Task 07: the app's `cleanup` hook has no caller left in the toolkit.
- 2026-12-19, decided by the agent: a `side.json` written before the app's last install counts as not published, so a build that knows no copies, installed outside `devcheck build`, never passes for being on one. Times that cannot be read refuse the command. Undo: `publishedSideIn` in `publishedSide.ts`.
- 2026-12-19, decided by the agent: `select` and `clear-selection` need the copy too, as they change a stored setting. Undo: their `guards` in `src/checkHooks/hooks.ts`.
- 2026-12-19, decided by the agent: `list` prints a count and the ids, `delete` the id, and no name leaves the app by either. Undo: `list` and `delete` in `hooks.ts`, their reports in `hookReply.ts`.
- 2026-12-19, decided by the agent: a blank name is refused for an import, a save and a companion, as the prefix rule did. Undo: `isName` in `hooks.ts`.
- 2026-12-19, decided by the agent: `stage-gpx` takes any GPX. Route files are named `route-<name>.gpx` and staged ones `DEVCHECK-route-<title>.gpx`; the trail keeps the name given. Undo: `gpxFileName` in `routeSpec.ts`, `stagedPath` in `stagedGpx.ts`.
- 2026-12-19, decided by the agent: the rule that the map is in front stays on the hooks that had it. Undo: `mapInFront` in `hooks.ts`.
