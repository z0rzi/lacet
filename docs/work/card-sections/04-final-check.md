---
status: open
blocked_by: [01, 02, 03]
final_check: true
---
# 04: final check on the phone

**What to build:** the work's device check, run once on the integrated build, with a check plan copied from this body (`.claude/skills/device-check/BRIEF.md`).

Before installing the new build, on the build installed now, take screenshots of these cards, each collapsed and open: a trail with elevation, a description and linked activities; a saved activity with a linked trail, a description and a companion; a recording along a trail with a climb.

From 01:
- [ ] Device: with every feature on, the three cards match the screenshots, collapsed and open: same content, same order, same spacing
- [ ] Device: with Ahead off, the open recording card has no ahead lines and the rest is unchanged; back on, they return in place

From 02:
- [ ] Device: a recording started with no trail shows the empty graph, "No elevation yet", and the collapsed card keeps its height when the line appears
- [ ] Device: with Elevation off, no card shows the graph, and the route on the map keeps its slope colours

From 03:
- [ ] Device: with Elevation off, the collapsed card shows the first row of tiles on a trail and on an activity, and the trail's end line on a recording along a trail, with the map's buttons just above the card, none covered
- [ ] Device: opening each of those cards shows the rest of the head in place, the title under it, nothing over the nav row (a strip of frames)
- [ ] Device: with Elevation and Ahead off, a recording's card collapses to its pip row and opens
- [ ] Device: a trail with no elevation shows its first tiles collapsed, and its title under its tiles open
- [ ] Device: no `error` line and no section `warn` line in the debug log at the end

Put every switch back as it was.

Owner's feel items: opening and closing a card whose head grows; the scrub and the vertical drag on the graph; the look of the cropped Stats, the single ahead line and the empty graph, in light and dark themes.
