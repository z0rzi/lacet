---
category: idea
size:
triage: rejected
priority: later
origin: owner
filed: 2026-10-26
blocked_by: []
---
# T-34: detect pauses and ask what to do with them on save

Owner idea. On the save screen, ask the user whether to keep the walking-around during detected pauses or remove it.

**Note, 2026-11-28** (scan for T-132). T-132 (features) rewrites the save form as a list of fields; a question about pauses on save should not be added to it another way.

**Note, 2026-12-02** (scan for T-145). T-145 trims a saved activity by hand: it drops points from a saved track and recomputes its stats. Cutting the walking-around of a pause is the same write, so this reuses T-145's rather than writing a second one (owner's ruling: separate Tickets, no order).

## Rejected

Folded into T-175 (owner, 2026-12-10): one rule for what a break is serves both showing breaks and cutting them.
