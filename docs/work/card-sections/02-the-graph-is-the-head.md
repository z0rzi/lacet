---
status: open
blocked_by: [01]
---
# 02: the elevation graph is a section, and the card's head

**What to build:** the head. A section may declare a fixed height, which makes it able to be a head. The elevation graph becomes a section of Elevation with its 62 dp, the layouts name it as the head of the three cards, and its special entry in the components list goes. The resolver gives the head beside the other sections: the layout's head when it is still in, otherwise the first section still in that can be one, otherwise none. The card draws the head under its pip row, in its own error boundary, and takes its resting height from the head's fixed height. Elevation gets its switch: off, the graph leaves the three cards. A recording with no trail has the graph from its first second, an empty plot reading "No elevation yet" until it has a profile.

- [ ] With the defaults the resolver gives the graph as head on the three cards, and the head is never among the other sections (tested)
- [ ] With Elevation off the graph is in no card; with no section able to be a head the resolver gives none, and the card rests on its pip row at 44 dp (tested)
- [ ] With the head's section out, the resolver gives the first section still in that can be a head (tested with a layout given by the test, since the graph is the only one so far)
- [ ] A trail or an activity with no elevation has no graph section; a recording with no trail always has it (tested)
- [ ] Rendered, a recording with no trail and no point shows "No elevation yet" in the graph's place, and the card's resting height is the same with the first profile as before it
- [ ] The heights the card had with a graph and with none are unchanged in their tests
- [ ] A head made to throw leaves the rest of the card rendered and the resting height unchanged, and writes one `warn` line (tested)
- [ ] With Elevation off the route display is still derived: the route keeps its slope colours and the ahead lines their times
- [ ] Elevation shows its switch on the Features page; Pace does not (tested)
- [ ] No code outside the components list and the layouts names the elevation graph to draw a card
- [ ] The features doc describes the head and no longer describes the graph's own kind of component
- [ ] `npm run verify` is green
