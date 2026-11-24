---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-11-15
from: "device check of the logcat mirror, 2026-11-15"
blocked_by: []
---
# T-114: `native-errors` reports Mapbox's attribution warning as a source or layer error

**Severity** (before the migration): minor.

Every launch logs, twice, `W Mapbox: [maps-android\MbxAttribution]: Attribution must be enabled
if you use data from sources that require it`. `kindOf` (`tools/device-check/logcatErrors.ts:14`)
takes a Mapbox warning for a style error when it matches `/\b(source|layer)s?\b/`, and "sources"
in that sentence matches, so `devcheck native-errors` exits 1 on a clean launch and lists the two
lines under "Mapbox style, layer and source errors". Seen in both device checks of 2026-11-15. A
check then has to read past a failure that is not one, which is how a real one gets read past too.

## Brief

**Summary:** `devcheck native-errors` does not report Mapbox's attribution warning as a source or layer error.

**Current behaviour:** every launch logs, twice, `W Mapbox: [maps-android\MbxAttribution]: Attribution must be enabled if you use data from sources that require it`; `kindOf` (`tools/device-check/logcatErrors.ts`) matches "sources" with `/\b(source|layer)s?\b/`, so `native-errors` exits 1 on a clean launch.

**Desired behaviour:** the attribution warning is not a style error; a real Mapbox source or layer warning (a source or layer the style cannot bind) still is.

**Key interfaces:**
- `kindOf` / `nativeErrors` (`tools/device-check/logcatErrors.ts`)

**Acceptance criteria:**
- [ ] Test-first: the attribution line yields no native error. Fails today
- [ ] Existing source/layer error lines in the tests are still reported
- [ ] `npm run verify` green

**Out of scope:**
- Turning attribution on in the map
