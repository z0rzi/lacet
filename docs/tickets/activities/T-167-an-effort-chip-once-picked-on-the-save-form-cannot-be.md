---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-12-08
from: feature-list
blocked_by: []
---
# T-167: an effort chip once picked on the save form cannot be cleared

Seen while building feature-list/03, where effort became optional. `EnumSelector` has no
deselect: on the save form, once an effort chip is tapped, tapping it again keeps it selected and
no control returns the field to no effort. A walker who taps one by mistake can only save with an
effort or discard.

Reproduce: stop a recording, on the save form tap Easy, tap Easy again: it stays selected; Save
stores `easy`.

**Triage, 2026-12-10.** Confirmed: `EnumSelector` calls `onChange(v)` on every tap and has no way
back to no value. It serves the sport and difficulty (always set) and every optional enum field of
the save form through the field registry (effort among them).

## Brief

**Summary:** on an optional choice, tapping the selected chip again clears it.

**Current behaviour:** on the save form, tapping Easy then Easy again keeps Easy selected; nothing
returns effort to no value, so Save stores `easy`.

**Desired behaviour:** for an optional enum field, a tap on the selected chip clears the field, and
Save stores no value. A required choice (sport, difficulty) keeps its chip selected on a second tap.

**Key interfaces:**
- `EnumSelector`: knows whether its field may be empty; `onChange` can give no value for one that may

**Acceptance criteria:**
- [ ] On an optional field, a second tap on the selected chip clears it (unit-tested)
- [ ] On the sport and difficulty selectors, a second tap leaves the chip selected (unit-tested)
- [ ] An activity saved after clearing effort is stored with no effort (unit-tested)
