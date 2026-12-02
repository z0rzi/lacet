---
status: open
blocked_by: []
---
# 03: the jump rule allows 100 km/h, whatever the sport

Spec: Implementation Decisions, "The jump rule"; Rulings revised, the fix-gate spec. ADR 0005,
first consequence.

**What to build:** the fix gate's allowance is computed from 100 km/h where it is computed from
36. The floor, the accuracy rule, the anchor and the candidate are untouched. The device-check walk
plan's comment on the jump rule says the new allowance.

- [ ] Test-first: a fix 250 m from its anchor 10 s later is kept, and one 400 m away is rejected
- [ ] A jump the size of the 2026-10-26 incident, 675 m in 5 s, is still rejected
- [ ] The existing gate tests state allowances that follow from 100 km/h, none left from 36
- [ ] The simulated walks of the device-check toolkit still pass the gate at every pace
- [ ] `npm run verify` green
