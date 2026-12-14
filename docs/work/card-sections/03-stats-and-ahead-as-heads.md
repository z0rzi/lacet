---
status: open
blocked_by: [02]
---
# 03: Stats and the ahead lines can be the head, and grow when the card opens

**What to build:** a head that shows a cropped form at rest and its full form open. Stats can be a head showing its first row of tiles, the ahead lines showing their first line, each at a fixed height worked out from the phone's font scale, with no layout needed. The full form is always laid out, its top being what the collapsed card shows: pulling the card up uncovers the rest with the pull, the details starting under the full form, and nothing uncovered lies under the nav row. With Elevation off, a trail's and an activity's collapsed card shows the first tiles, and a recording along a trail shows its end line. A trail or an activity with no elevation shows its first tiles too. The card tells each part whether it is on the screen, so the ahead lines read the walker's curve while collapsed only when they are the head.

- [ ] With Elevation off the resolver gives Stats as head on a trail and an activity, the ahead lines on a recording along a trail, none on a recording with no trail; with Ahead off too, none on any recording (tested)
- [ ] A trail and an activity with no elevation have Stats as head; a recording along such a trail has none (tested)
- [ ] The card's heights are tested with a head that grows: at rest the fixed height alone counts, open the full form does, and the open card stops at the 80% cap; every earlier expected height is kept
- [ ] The fixed heights of Stats and of the ahead lines follow the font scale (tested)
- [ ] The resting height never depends on a measured layout
- [ ] With the ahead lines as head, the curve is read while the card is collapsed on the visible Map, and not while the Map is covered or the app is in the background (tested); as a section under the title they read it only while the card is open, the existing tests unchanged
- [ ] What the crop hides is out of the accessibility tree while the card is collapsed, and in it once open (tested)
- [ ] The debug-log doc says when the curve is read with the ahead lines as head; the features doc says how a section crops
- [ ] `npm run verify` is green
