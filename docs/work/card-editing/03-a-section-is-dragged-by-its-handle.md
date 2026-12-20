---
status: open
blocked_by: [02]
---
# 03: a section is dragged by its handle

**What to build:** each shown section's row in the editor has a handle. Dragging it reorders the sections, the list scrolling when the finger nears its edge, and the order is kept when the row is dropped.

First of all, install `react-native-sortables` at the version the spec pins and confirm it type-checks and runs against this app's reanimated, worklets and gesture-handler. If it does not, stop and report what fails: the choice of another way is the owner's.

- [ ] The library is pinned to the exact version, and only the one shared reorder list imports it, registered in the seam registry and in the seams doc
- [ ] No haptics module is linked into the Android build: the autolinking's list of native modules is the same before and after the install
- [ ] The reorder list takes its rows and gives the new order when a row is dropped, and knows nothing of sections, so that the tiles and the figures of T-162 can use it
- [ ] Shown sections have a handle labelled with their name; the head and the hidden sections have none and cannot be dragged, and nothing can be dropped above the head
- [ ] The new order handed over by the list is stored by the move rule of 01, once per drop, and a drop in place stores nothing
- [ ] A cancelled drag leaves the layout as it was
- [ ] The eye, the star, and "Move up" and "Move down" still work on every row
- [ ] The editor still has one scroll, the card's, which the reorder list scrolls during a drag
- [ ] `npm run verify` is green
