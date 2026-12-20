---
category: enhancement
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-12-20
from: company-pace
blocked_by: []
---
# T-213: a long-press on a companion's chip renames it on the start sheet and the pencil's sheet too

T-196 gave the save form's chips a long-press that renames a name, and the owner ruled in its triage
(2026-12-20) that it works wherever these chips are used. The sheets that pick a recording's company
landed the same day with the same chips, and their long-press does nothing: `NamesInput`
(`src/namedChoices/NamesInput.tsx`) renames only for a holder that gives it `whileBusy`, and `SportSheet`
(`src/recording/SportSheet.tsx`) gives none.

What the sheets need that the form does not:

- On the start sheet, a long-press stops the countdown for good, as a tap on a chip does, and "Start now"
  waits for a rename being written, or the recording starts with the old name.
- On the pencil's sheet, the running session's company follows the rename or the merge, or the save
  stores the old name again as a new companion.
- The rename sheet opens over a sheet already open: to look at on the phone, both sheets being modal.
