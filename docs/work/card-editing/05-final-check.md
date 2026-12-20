---
status: open
blocked_by: [01, 02, 03, 04]
final_check: true
---
# 05: final check on the phone

**What to build:** the work's device check, run once on the integrated build, with a check plan copied from this body (`.claude/skills/device-check/BRIEF.md`).

Before installing the new build, on the build installed now, take screenshots of these cards, each collapsed and open: a trail with elevation; a saved activity with a linked trail, a description and a companion; a recording along a trail.

From 01:
- [ ] Device: with nothing arranged, the three cards match the screenshots, the Edit line aside

From 02:
- [ ] Device: Edit shows the scope line, the starred head, the handles and, once a section is hidden, the Hidden group; the head stays above the editor
- [ ] Device: starring another section changes the head above the editor, and what the collapsed card shows after Done, the map's buttons just above the card
- [ ] Device: back leaves the editor, then collapses the card; pulling the card down leaves the editor too
- [ ] Device: reset asks, then gives this card back its defaults

From 03:
- [ ] Device: a drag by the handle reorders, and the card shows the new order after Done and after the app is stopped and started again
- [ ] Device: that order is on the cards of that sport only: an activity of another sport keeps the defaults
- [ ] Device: with a list longer than the card (a large font scale if needed), a drag near its edge scrolls it, and the row lands where it is dropped
- [ ] Device: during a drag by the handle the card does not move; a vertical drag elsewhere on a row scrolls the list or moves the card

From 04:
- [ ] Device: a long-press on the graph opens Elevation's page, and one on the ahead lines opens the Features page with Ahead's row in view
- [ ] Device: a sideways drag on the graph still scrubs, and a vertical one from it still opens the card, with no page opened
- [ ] Device: while recording, editing the card and opening a feature's settings leave the recording running, its points still coming

At the end:
- [ ] Device: no `error` line and no section `warn` line in the debug log, and one `card layout changed` line per change made

Reset every card arranged, and put every switch and the font scale back as they were.

Owner's feel items: the drag; finding the editor; the long-press's length; the look of the editor in light and dark themes.
