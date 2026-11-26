---
category: bug
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-11-25
from: T-43
blocked_by: []
---
# T-128: a changed patch never reaches node_modules until postinstall runs again, and builds ship without it

Found while building T-43, 2026-11-25. `npx patch-package` in the main checkout failed on
`expo-task-manager+57.0.12.patch`: `node_modules/expo-task-manager` held only `setPersisted(false)`,
the whole of the patch as `70f6284` wrote it, and none of the three `TaskService` hunks
(keep-host, invalidate-only, clear-both) that `b561d9e` (2026-11-15,
recording-survives-process-death) added. The package's files date from 2026-11-14: nothing ran
`postinstall` after the patch file changed, so `node_modules` kept the old patch and every gate
stayed green.

What it costs: a release build from this checkout compiles the half-patched module (it is in
`buildFromSource`), so it ships without the `TaskService` hunks, which are what keep a recording
alive across the death of its process (`docs/architecture/native-patches.md`). Seen: a T-43 build
installed on the owner's phone at 2026-11-25 ~16:10 held the markers `last location task failed`
and `StatusBarManagerCompat setStyle` and no `TaskService` marker (strings of the pulled APK's dex).
Supposed, not checked: every build made here since 2026-11-15 lacked them too; the APK that would
show it is replaced. Worktrees share this `node_modules` through a symlink, so their builds would
be the same.

Repaired by hand for T-43: the pristine `TaskManagerUtils.java` from `npm pack
expo-task-manager@57.0.12` copied back, then `npx patch-package`: all four patches `✔`. Nothing
prevents it happening again.

Where the fix goes: a check that fails when a patch under `patches/` is not applied to
`node_modules` (patch-package's own apply, or a marker check), run by `npm run verify` and by
`devcheck build` before it compiles, so a stale `node_modules` stops the build instead of shipping.

## Comments

> *Comment written by an AI agent.*

2026-11-26: the build on the owner's phone now, installed 2026-11-25 16:08:28 with identity
`40cd38c` (after the hand repair), holds all three `TaskService` markers (keep-host,
invalidate-only, clear-both) and `last location task failed`, read from the strings of the pulled
APK's dex. So the phone is back on a fully patched build; the half-patched one above was an earlier
install.
