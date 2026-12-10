---
category: enhancement
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-12-08
from: T-132
blocked_by: [T-160]
---
# T-161: a card's sections are arranged on the card itself, per sport

Piece 6 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). 

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Pill**, **Sport**. ADR 0005 holds: a sport is settings, never a branch.

**Triage, 2026-12-10.** No drag or reorder library is installed: the work picks one, checked against reanimated 4.5, beside the edit mode, the per-sport storage and the long-press.

## Brief

**Summary:** the walker arranges a card's sections on the card itself: order, hidden, head, reset, and a long-press to a feature's settings.

**Current behaviour:** after T-160 each card reads its sections and head from a list per sport and per card, fixed at the defaults.

**Desired behaviour:**

- An open card ends with an **Edit** line, above the nav row. It turns the card into its edit mode,
  which scrolls like any content.
- The top line names the scope: "Editing the activity card for Running", with the card (trail,
  recording, activity) and the sport's title form. A trail's card is edited for its intended sport.
- The head is the first row, starred, locked, with no handle. Under it the shown sections, each
  with an eye and a drag handle; nothing can be dropped above the head. A section that can be a
  head carries an empty star: a tap makes it the head, sends it to the top and returns the old head
  to the top of the list. A section that cannot be a head has no star.
- Under a "Hidden" heading, dimmed, the hidden sections with a crossed eye. A tap on the eye
  brings one back as the last shown section. A tap on a shown section's eye hides it; the head
  cannot be hidden.
- Listed: every section of a feature that is on and whose subject can have its data on this card,
  empty ones by name. Not listed: sections of a feature turned off, and those that can never have
  data here.
- Edit mode ends with "More features in Settings" (opens the Features page) and "Reset the
  activity card for Running", which returns this card for this sport to the defaults after a
  confirmation. Leaving edit mode: a Done control, back, or closing the card; every change is
  already applied and stored.
- The choices are persisted per sport and per card, as differences from the defaults. Editing one
  card changes no other card and no other sport. A failed hydration shows the defaults.
- Each row offers "move up" and "move down" as accessibility actions.
- **Long-press** on a section, in or out of edit mode, opens its feature's own page when it has
  one, else the Features page scrolled to its row. It works during a recording, which goes on.

**Key interfaces:**
- The resolver of T-160: reads the stored choices where it read the defaults
- A reorder list on `react-native-gesture-handler` and `react-native-reanimated`: the spec checks a library against reanimated 4.5 before taking one
- `preferencesStore`: the layouts, same partialize pattern as `paceSpeedBySport`

**Acceptance criteria:**
- [ ] A pure function applies move, hide, show, star and reset to a layout: a move above the head is refused, a starred section goes first and the old head leads the list, a shown-again section goes last, the head cannot be hidden
- [ ] A layout edited for Running's activity card leaves Running's recording card and Hiking's activity card on their defaults
- [ ] The stored layout holds nothing when it equals the defaults
- [ ] A stored layout naming a section that no longer exists is read without it and does not throw
- [ ] Reset returns the card to the defaults
- [ ] A section of a feature turned off is in neither list; turned on again, it is where it was
- [ ] Device: Edit shows the scope line, the starred head, the handles and the Hidden group; a drag reorders, and the card shows the new order after Done and after a restart
- [ ] Device: starring another section changes what the collapsed card shows
- [ ] Device: a long-press on the graph opens the Features page at Elevation
- [ ] **User:** dragging feels right, and the edit mode is found without being told

**Out of scope:**
- The Stats tiles and "Edit pill": T-162
- Copying a layout to another sport
- A layout page in Settings
