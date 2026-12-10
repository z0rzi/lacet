---
category: bug
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-11-16
from: "[[2026-11-15-check-hooks-design]]"
blocked_by: []
---
# T-118: `devcheck zoom` cannot pinch on the owner's phone, `sendevent` is refused

**Severity** (before the migration): should-fix.

In the check-hooks final check of 2026-11-16 (its report, part 2, step 7 and "Other
observations"), `devcheck zoom` failed with `sendevent: /dev/input/event5: Permission denied`.
The node is `crw-rw---- root input` and the shell user is in group `input`, so SELinux is the
likely refusal. `zoom` (`tools/device-check/zoom.ts:17`) writes its pinch as one `adb shell` line
of `sendevent`s (`pinchScript`, `tools/device-check/pinchPlan.ts:33-36`), so it fails before a
finger lands, every time.

The refusal was known before the command existed: the toolkit spec put multi-touch out of scope
because "`sendevent` is refused on this phone" (`docs/design/specs/2026-11-10-device-check-toolkit-design.md:329`),
and `device-checks.md` (Map twist) says the same. `zoom` was added on 2026-11-13 (`c527106`)
and the skill offers it (`.claude/skills/device-check/SKILL.md:176`, `:240`) as if it worked.

What it blocked: draped-route-overlay/01's endpoint dots over the arrows, owed in
`device-checks.md` under the check-hooks entry. At the fitted zoom no arrow reaches an endpoint
(`.scratch/device-checks/2026-11-16/04-climb-ends.png`), so the claim needs a zoom in at each end.

Two ways out, for the owner: drop `zoom` and its skill lines, back to the 2026-11-10 ruling; or
set the camera without touch, through a check hook that zooms the map by the provider port, which
leaves the gesture itself the owner's.

**Triage, 2026-12-10.** T-141 (MapLibre) rewrites the `CameraController` member this adds.

## Brief

**Summary:** A check sets the map's zoom and centre through a check hook instead of a pinch, and the `zoom` command, which can never work on this phone, is gone.

**Current behaviour:** `devcheck zoom` writes its pinch as `sendevent`s, which the phone refuses (`Permission denied` on `/dev/input/event5`, SELinux likely), so it fails before a finger lands, every time; the skill still offers it. No hook moves the camera, so a claim about what is drawn at a given zoom (draped-route-overlay/01's endpoint dots over the arrows, owed in `device-checks.md`) has no way to set its stage.

**Desired behaviour:**
- A `camera` check hook moves the map's camera: centred on the start or the end of the trail shown, or on a given point, at a given zoom. It turns follow off first, as the map's own fits do, and is refused like the other write hooks (map not in front, a recording a hook did not start).
- It goes through the map port (`CameraController`), with a semantic member; no Mapbox call outside the provider.
- `state` reports the camera's zoom, so a check can confirm where the hook left it.
- `zoom`, `pinchPlan` and their tests are removed, with the `zoom` lines and the `do` step in the device-check skill; the skill's rule that the gesture itself is the owner's stays.

**Key interfaces:**
- `CameraController` (`src/map/provider/types.ts`): a member that sets centre and zoom, implemented in the Mapbox provider
- `src/checkHooks/hooks.ts`: the `camera` hook; `tools/device-check/` its command
- `.claude/skills/device-check/SKILL.md`: the command table

**Acceptance criteria:**
- [ ] Test-first on the hook: refused when the map is not in front or during a recording a hook did not start; otherwise asks the camera for the right centre and zoom, follow off
- [ ] `devcheck camera` (or the name chosen) and its `do` step exist; `zoom` and `pinchPlan` no longer do
- [ ] `state` prints the zoom
- [ ] The skill text matches: `camera` listed, `zoom` gone
- [ ] `npm run verify` green
- [ ] Device: with a `DEVCHECK` trail shown, the hook centres on its end at zoom 17 and a `shot` shows the end there

**Out of scope:**
- Pinch or any multi-touch gesture, which stays the owner's to check
- Checking the endpoint dots themselves (owed in `device-checks.md`)
