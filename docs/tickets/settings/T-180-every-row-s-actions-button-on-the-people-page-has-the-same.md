---
category: bug
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-13
from: docs/specs-archives/2026-12-11-feature-folders.md
blocked_by: []
---
# T-180: every row's actions button on the People page has the same accessibility label

From the retrospective of feature-folders (squashed `00cef5d`). On the People page (Settings →
Features → People, drawn by `NamesPage` in `src/namedChoices/`), every row's ⋮ button is labelled
`${Noun} actions`, "Companion actions", whatever the row. A screen reader hears the same label on
every row, with nothing saying whose menu it opens.

The device toolkit cannot choose one row's button either. Checked against the code, 2026-12-13:
`findByLabel` (`tools/device-check/uiDump.ts`) takes the first visible node whose label matches
exactly, so `tap 'Companion actions'` opens the first row's menu, never a chosen one. The
2026-12-11 final check opened a row's menu by tapping the row itself instead, labelled
`Actions for DEVCHECK X` (`pressAccessibilityLabel`, given to `EntityListItem`).

The other ⋮ buttons with a fixed label, "Trail actions" and "Activity actions", sit on an info
sheet that shows one item, where the fixed label is unambiguous. `NamesPage` is the only list with
a ⋮ per row; tags (T-159) are to reuse it, so they get the fix with it.

## Brief

**Summary:** each row's actions button on a names page is labelled with the row's name.

**Current behaviour:** every row's ⋮ button on the People page is labelled "Companion actions".
The row itself is labelled "Actions for <name>".

**Desired behaviour:**
- The ⋮ button of a row is labelled `<Noun> actions for <name>` ("Companion actions for Ana"):
  unique per row, naming the row, and distinct from the row's own label so that a label still
  finds one element.
- The row's own label and what a tap on either does are unchanged.

**Key interfaces:**
- `NamesPage`: the `accessibilityLabel` it gives `EntityListItem`'s `actions`

**Acceptance criteria:**
- [ ] Test-first in `NamesPage`'s tests: with two names, each row's ⋮ button has its own label naming that row, and pressing one opens that name's menu
- [ ] No two of the page's rows and ⋮ buttons share a label
- [ ] `npm run verify` green
- [ ] Device: on the People page with two `DEVCHECK` companions, `tap 'Companion actions for DEVCHECK <second>'` opens the second one's menu

**Out of scope:**
- The fixed labels of the trail and activity info sheets' ⋮ buttons
