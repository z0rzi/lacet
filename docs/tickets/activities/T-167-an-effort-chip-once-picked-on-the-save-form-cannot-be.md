---
category: bug
size:
triage: needs-triage
priority:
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
