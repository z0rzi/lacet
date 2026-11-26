---
status: open
blocked_by: []
---
# 03: `native-errors` stays quiet on Mapbox's attribution warning

Closes T-114. Spec: Implementation Decisions, "`native-errors`".

**What to build:** `devcheck native-errors` no longer reports Mapbox's
`[maps-android\MbxAttribution]: Attribution must be enabled…` warning as a source or layer
error, so it exits 0 on a clean launch. The line is left out by the component tag Mapbox puts in
brackets at the head of the message, not by its sentence. Every other Mapbox warning that names a
source or a layer is still a style error.

- [ ] Test-first: the attribution line yields no native error. It fails before the change
- [ ] The existing source and layer error lines in the tests are still reported
- [ ] `npm run verify` green
