---
status: open
blocked_by: []
---
# 01: a card is drawn from the layout stored for its sport

**What to build:** each card reads its head, its order and its hidden sections from the walker's choices for that sport and that card, and from the defaults where there are none. The rules that change a layout exist, and each change is stored and logged. No control on the card yet: with nothing stored, every card looks as before.

The layout rules are pure and their tests are written first.

- [ ] Move, hide, show and star give the layouts the spec's rules state, each refusal included: above the head, hiding the head shown, starring a hidden section or one that cannot be a head
- [ ] A section that is not listed (its feature off, or its need not met) keeps its index when the listed ones are moved, and is back there once its feature is on
- [ ] Starring while the card shows a fallback head puts the head that was shown first among the others, and the chosen one after it
- [ ] The resolver leaves hidden sections out, never takes one as the head, and gives no head when every possible one is hidden; every existing test of the resolver still holds
- [ ] A layout edited for Running's activity card leaves Running's recording card and Hiking's activity card on their defaults
- [ ] The store holds no entry for a card on its defaults, after a change undone by hand as after a reset
- [ ] A stored layout with an unknown section, one its card cannot hold, a duplicate, an unknown sport or card, or of a wrong type is read without it and does not throw
- [ ] A stored layout that does not name a section its card can hold is read with it at its default place
- [ ] A layout survives a hydration; a failed hydration shows the defaults and does not write over what is stored
- [ ] Each change writes one `card layout changed` line with the card, the sport, the change and the section; a change that changes nothing writes none
- [ ] The rendered map card follows a stored layout: its head, its order, its hidden sections
- [ ] The features doc and the debug-log doc describe the layouts, the stored choices and the new line
- [ ] `npm run verify` is green
