---
status: open
blocked_by: [04]
---
# 09: pace or speed is remembered per sport

Spec: Implementation Decisions, "The pace figure" and "Storage" (pace or speed per sport); Rulings
revised, hiking-ux D29 and D38.

**What to build:** the pill's third figure reads its mode for the session's sport: the sport's
default from the list (pace for the on-foot sports, speed for ride) unless the user tapped it for
that sport. A tap stores the other mode for that sport alone. The persisted preference holds only
the sports whose choice was changed; the old single value is dropped, not migrated.

- [ ] Test-first: with nothing stored, each on-foot sport reads pace and ride reads speed
- [ ] A tap during a ride stores pace for ride and leaves every other sport on its default
- [ ] The persisted state holds only the sports changed, and a state written by the old version hydrates without error
- [ ] A change of sport during a recording switches the figure to that sport's mode
- [ ] `npm run verify` green
