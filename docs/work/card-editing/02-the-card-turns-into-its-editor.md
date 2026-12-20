---
status: open
blocked_by: [01]
---
# 02: the card turns into its editor

**What to build:** an open card ends with an Edit line. A tap turns everything under the head into the editor: the scope line with Done, the head's row, the shown sections, the hidden ones, the way to the Features page and the reset. The walker hides, shows and stars sections, and a screen reader moves them up and down. Dragging comes with 03.

- [ ] The Edit line is the last thing in the details of the trail, recording and activity cards, and of a card with no section to show under its title
- [ ] The editor's first line names the card and the sport's title form ("Editing the activity card for Running"); a trail's card names its intended sport
- [ ] The editor opens at its top, whatever the details were scrolled to
- [ ] The head's section stays drawn above the editor, and changes at once when another is starred
- [ ] The head's row has a full star and no eye; a shown section has an eye, and an empty star only if it can be a head; a hidden one is dimmed under "Hidden", with a crossed eye and no star
- [ ] Listed are the sections of features that are on and whose need the subject meets, empty ones included, each by the name its declaration gives; a card with no head has no head's row, and one with nothing hidden has no "Hidden" heading
- [ ] The eye and the star are labelled with their section's name
- [ ] A shown row offers "Move up" and "Move down" as accessibility actions, each only where the move is possible
- [ ] After Done, the card shows the sections as arranged
- [ ] Reset asks first, then returns this card for this sport to the defaults and no other; it is greyed while the card is on its defaults
- [ ] Done and back leave the editor with the card open, and a second back collapses the card
- [ ] A card that comes to rest collapsed, another subject, another sport or another mode ends the editor
- [ ] "More features in Settings" opens the Features page; the editor is still there on the way back, and lists the section of a feature just turned on
- [ ] The features doc describes the editor and a section's name, and its touch-list row for a new section names them
- [ ] `npm run verify` is green
