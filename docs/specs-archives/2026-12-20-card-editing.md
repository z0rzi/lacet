---
date: 2026-12-20
closes: [T-161]
---
# A card's sections are arranged on the card itself, per sport

From T-161 (owner, 2026-12-07 and 2026-12-08), cut from T-132, built on the sections of T-160 (spec
`card-sections`). The test seams, and the head staying in view while editing, were agreed with the
owner on 2026-12-20. Terms are the glossary's: **Feature**, **Section**, **Head**, **Card**, **Pill**,
**Sport**. ADR 0005 holds: a sport is settings, never a branch.

## Problem Statement

Every walker gets the same cards. The order of the sections, and the one the collapsed card shows, are
fixed in code. A runner who wants the figures first, or a hiker who never reads the list of linked
activities, can only turn a whole feature off, everywhere and for every sport. And nothing on a card
says where a block comes from, or where its settings are.

## Solution

An open card ends with an **Edit** line. It turns the card into its own editor: a list of its sections,
which the walker drags into order, hides with an eye, and stars to choose the head. The choice holds for
that card and that sport alone, is kept at once, and can be reset.

A long-press on a section, while editing or not, opens the settings of the feature it comes from.

## User Stories

1. As the walker, I want an Edit line at the end of an open card, so that I find how to arrange it where I read it.
2. As the walker, I want the first line of the editor to name the card and the sport, so that I know what my changes apply to.
3. As the walker, I want to drag a section by its handle, so that what I read most comes first.
4. As the walker, I want to hide a section with its eye, so that a card holds only what I use.
5. As the walker, I want hidden sections listed apart and dimmed, so that I can bring one back.
6. As the walker, I want a section I bring back to come last, so that it disturbs nothing I arranged.
7. As the walker, I want to star the section the collapsed card shows, so that I read it without opening the card.
8. As the walker, I want the star only on sections that can be the head, so that I am not offered what cannot work.
9. As the walker, I want the old head to lead the list when I star another, so that I do not lose it.
10. As the walker, I want the head to stay in view while I edit, so that I see at once what starring does.
11. As the walker, I want nothing to go above the head, so that the list reads as the card does.
12. As the walker, I want the head to have no eye, so that I do not empty the collapsed card by mistake.
13. As the walker, I want to arrange the running cards apart from the hiking ones, so that each sport shows what it needs.
14. As the walker, I want to arrange the recording card apart from the activity card, so that what I read on the move differs from what I read at home.
15. As the walker, I want a trail's card to follow its intended sport, so that it is arranged as that sport's trails are.
16. As the walker, I want every change kept as I make it, so that there is nothing to save.
17. As the walker, I want my arrangement back after a restart, so that I set it once.
18. As the walker, I want to leave the editor with Done, with back, or by closing the card, so that I am never stuck in it.
19. As the walker, I want back to leave the editor first and close the card next, so that one press undoes one step.
20. As the walker, I want to reset this card for this sport, so that I can try things without fear.
21. As the walker, I want the reset to ask first, so that a slip does not lose my arrangement.
22. As the walker, I want a section that is empty today still listed by name, so that I can place it before it has anything.
23. As the walker, I want sections that can never show here left out of the list, so that it holds only what I can act on.
24. As the walker, I want the sections of a feature I turned off left out, and back where they were once it is on, so that the switch stays free to try.
25. As the walker, I want a way from the editor to the Features page, so that I can turn on what is missing.
26. As the walker back from the Features page, I want the editor still open, so that I place what I just turned on.
27. As the walker, I want to long-press a section to reach its feature's settings, so that I need not look for them.
28. As the walker, I want a long-press on a section whose feature has no page to show its row on the Features page, so that I land on its switch.
29. As the walker, I want the graph's scrub, the card's pull and the scroll to work as before, so that the long-press gets in nobody's way.
30. As the walker recording an outing, I want to edit the card and open settings while it goes on, so that I need not stop.
31. As the walker using a screen reader, I want "move up" and "move down" on each row, so that I can order sections without dragging.
32. As the walker using a screen reader, I want the eye and the star to say which section they act on, so that I know what I press.
33. As the walker with a long list or a large font, I want the editor to scroll, and to scroll by itself while I drag near its edge, so that every row is in reach.
34. As the walker updating the app, I want a new section to appear in its usual place on a card I arranged, so that I do not miss it and lose nothing.
35. As the walker, I want a damaged or outdated stored arrangement to fall back to something usable, so that a card always opens.
36. As the owner reading the debug log, I want each change of a layout written, so that I know what a field report was showing.
37. As an agent building T-162, I want a layout that can hide a section by default and one shared reorder list, so that the tiles and the figures reuse both.
38. As an agent building T-164, I want a new section to appear in the editor from its declaration alone, so that splits touch no editor code.

## Implementation Decisions

### The layout

- A card's layout is its head, its other sections in order, and its hidden sections. The defaults are
  today's, with nothing hidden. The hidden part is in the defaults' shape from the start, since T-162
  hides Stats on the recording card.
- A layout always names every section its card can hold, whatever the features turned off or the subject
  shown. That is what lets a section come back to its place.
- The choices are kept per sport and per card. A sport and card on its defaults has no entry: each change
  that lands on the defaults removes it.
- The function that gives a card's layout for a sport takes the stored choices and reads the defaults
  where there is none. The resolver keeps its rules, and leaves the hidden sections out.
- A hidden section is never taken as the head. So a recording whose only possible heads are hidden rests
  on its pip row, as it does today with Elevation and Ahead off.

### The rules of a change

Pure functions, from a layout to the next one. They take what the editor lists, since the walker acts on
what they see.

1. **Listed** are the sections of a feature that is on, or of none, whose need the subject meets: the
   resolver's own test. Empty ones are listed. The head shown is the resolver's.
2. **Move** reorders the listed sections under the head. A section not listed keeps its index. A move
   above the head is refused.
3. **Hide** takes a section out of the order and puts it last of the hidden. The head shown cannot be
   hidden.
4. **Show** takes a section out of the hidden and puts it last of the order.
5. **Star** makes a section the head. The head it replaces leads the others. When the card was showing
   another head because the chosen one was out (its feature off, no elevation), the one shown leads and
   the chosen one follows it. A section that cannot be a head, or is hidden, is refused.
6. **Reset** removes the entry of this sport and card.

A change that changes nothing stores and logs nothing.

### Reading what was stored

- A code no section has, a section its card cannot hold, a duplicate, an unknown sport or card: dropped.
  Nothing throws.
- A section the stored layout does not name (one a later version adds) comes in where the defaults have
  it: after the nearest section before it there, or hidden if the defaults hide it.
- A head that is gone or cannot be one: the first that can takes its place.
- A layout that reads as the defaults is none.

### Storage

- The preferences store holds the layouts, persisted as the pace or speed per sport is, through the same
  partialize and the same reading at hydration. The rules live beside the sections, with no component
  and no store, so the store can read them. A failed hydration shows the defaults and writes nothing
  over what is stored, as today.
- Whether a card is being edited is in memory only.

### The editor

- The **Edit** line is the last thing in the open card's details, after the sections, on the three cards.
  It is drawn once, where the sections are drawn.
  It is the word alone, centered, with no icon (owner, 2026-12-20).
- Editing replaces all the details, the title row included. **The head stays pinned above them** as it is
  when the card is open, and changes at once when another is starred (owner, 2026-12-20). The card's
  resting height, the map's controls and the camera need no case for it.
- From top to bottom, in the card's own scroll, starting at its top:
  - "Editing the activity card for Running", with the card's name and the sport's title form, and
    **Done** beside it;
  - the head's row: a full star, no eye, no handle. No such row when the card has no head;
  - the shown sections: name, an empty star if it can be a head, an eye, a handle;
  - "Hidden", when there are some: the hidden ones dimmed, in the order they were hidden, with a crossed
    eye, no star and no handle;
  - "More features in Settings", which opens the Features page;
  - "Reset the activity card for Running", which asks first. Greyed while the card is on its defaults.
- A section's declaration gains its name: Elevation graph, Ahead, Stats, Description, Who was there, Tags,
  Linked activities.
- **Leaving**: Done and back return to the card, still open; a second back collapses it. A card that
  comes to rest collapsed is no longer being edited; one pulled part-way and let go open still is.
  Another subject, sport or mode ends it too: the editor belongs to the subject it was opened on.
- Going to the Features page or to a feature's page from the card leaves it as it is, editor included.
  The nav row collapses the card, as today.
- The eye, the star and the handle are labelled with the section's name. A shown row offers "Move up" and
  "Move down" as accessibility actions, each only where it is possible.

### Dragging

- **`react-native-sortables` 1.10.1** (MIT), pinned. Checked on 2026-12-20 by reading the package: it is
  developed against reanimated 4.5.1 and worklets 0.10.1, the versions here that day (reanimated is 4.5.5 since), its 1.10.0 names the support
  of both, and it has an adapter for gesture-handler 2. It gives a handle, rows of different heights and
  scrolling while dragging. It has not been run in this app: the Task that installs it does so first.
- Passed over: `react-native-draggable-flatlist`, last published in May 2025, before reanimated 4.5;
  `react-native-reorderable-list`, a virtualised list that would be a second scroll in the card's, and
  whose API is declared unstable; `react-native-reanimated-dnd`, last published in March 2026 and
  developed against reanimated 4.2.1, before 4.5 was out.
- The library lists a haptics package as an optional dependency. The app wants no haptics and no new
  native module: it must not end up linked into the build.
- One shared component wraps the library: a reorder list, given its rows and told the new order. It is
  registered as a seam, so T-162 takes it and a swap touches one place.
- Only the handle drags. A drag from it wins over the card's pull and over the scroll. Anywhere else on a
  row, they work as before. The change is applied when the row is dropped; a cancelled drag changes
  nothing.

### The long-press

- It opens the feature's own page when it has one (Elevation, People, Tags), otherwise the Features page
  scrolled to its row (Ahead, Description). T-161 said a long-press on the graph opens the Features page
  at Elevation: Elevation has had its own page since, so it opens that.
- A section of no feature (Stats, the linked activities) has no settings: a long-press does nothing.
- A finger that moves gives it up: the scrub, the pull and the scroll win.
- On the card it must add no box round a section that draws nothing, which would leave a gap. So a
  feature's section wraps its own content in one shared component, which reads what to open from the card
  by context, as a section already reads how much of it is shown. A section imports neither the
  components list nor the router.
- In the editor, a row answers it the same way, its handle aside.
- The Features page takes the feature to show as a parameter of its address, and scrolls to it once laid
  out. An unknown one is ignored.

### The debug log

One `info` line under `settings` per change, `card layout changed`, with the card, the sport, the change
(move, hide, show, star, reset) and the section.

### Documentation

- The features doc: the layout's three parts and its rules, the stored choices, the editor, a section's
  name, the long-press wrapper, the touch-list row of a new section.
- The debug-log doc: the new line. The seams doc: the reorder list's row.

## Testing Decisions

A good test states what a card shows, or what is stored, after what the walker did. None asserts how a
row is built. Four seams, agreed with the owner on 2026-12-20:

- **The layout rules** (new, pure, written first; prior art: the sections' tests). Each rule above, with
  its refusals. A section not listed keeps its index through a move. Star when the shown head is a
  fallback. A feature off then on. Each case of reading: unknown, duplicate, missing, no head, garbage.
  The resolver with hidden sections, every possible head hidden included.
- **The preferences store** (existing). A layout edited for Running's activity card leaves Running's
  recording card and Hiking's activity card on their defaults. Nothing stored at the defaults. What is
  persisted, hydration of a good and of a bad value, a failed hydration. One log line per change, none for
  no change.
- **The map card, rendered** (existing). The Edit line on the three cards. The scope line. The rows and
  which have a star, an eye, a handle. Hide, show, star, move up and down, and what the card shows after
  Done. Reset and its confirmation. Back, collapse and another subject leaving the editor. The long-press
  on a section with a page, without one, and of no feature. No gap left by an empty section.
- **The Features list** (existing). It scrolls to the feature asked for, and to nothing for an unknown one.

The drag is not unit-tested: what it hands over is the move rule, which is. If the library cannot render
under Jest's reanimated mock, the rendered test replaces the one wrapper with a plain list.

On the phone, once, in the final check: the editor as a whole, a drag by the handle, a drag near the edge
of a list that scrolls, the pull and the scrub still working, the new order after a restart, starring
another section and the collapsed card, the long-presses, all of it during a recording once.

Only the user can judge: whether dragging feels right, whether Edit is found without being told, and the
look of the editor in both themes.

## Existing shape

- **The pace or speed per sport and the feature switches** are the closest shape for storage: a difference
  from a default, removed when back on it, read entry by entry at hydration. The layouts follow them in
  the same store.
- **The Features page's rows** are the closest list. Not shared: they are bordered rows with an icon, a
  subtitle and a switch, the editor's are compact with up to three icon controls. The icon controls are
  the shared icon button.
- **The resolver** already decides what is out and which section is the head. The editor asks it, and has
  no test of its own for what it lists.
- **The sheets' back handling** is reused for leaving the editor.
- **Extracted to be shared**: the reorder list, which T-162 uses for the tiles and the figures, and the
  long-press wrapper, written once for five sections.
- **The record button's hold** is the one long-press there is. Not shared: it runs a progress ring and a
  release, and stops a recording.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| The preferences fail to load | The default cards; a change made then shows but is not stored, as for the other preferences | The next launch |
| A stored layout is malformed, or names what no longer exists | The rest of it applies, or the defaults | None needed |
| A drag is cancelled (a call, the app left) | The row returns to its place, nothing stored | Drag again |
| The trail, the activity or the recording goes away while editing | The editor closes with it, changes made are kept | None needed |
| A feature is turned off while its section is the head | The next possible head, as today; the editor stars that one | Turn it on again: it is the head again |
| Every possible head is hidden or out, on a recording | The card rests on its pip row and still opens | Show one in the editor |
| A section throws while drawing | Nothing in its place, as today; its row in the editor still hides it | Hide it |
| The editor throws | The root error boundary, as the card's title row today | Try again |
| A very large font | Rows grow, names wrap, the editor scrolls | None needed |

Offline and permissions: nothing here reads the network or asks for a permission.

## Out of Scope

- The Stats tiles, the pill's figures and "Edit pill": T-162.
- Copying a layout to another sport, or applying one to every sport.
- A page in Settings to arrange the cards.
- Telling a trail's card from an activity's: T-200.

## Further Notes

- Arranging a card whose subject lacks something (a trail with no elevation) changes that sport's card for
  every subject. The sections missing from the list keep their place, so nothing is lost.
- Rejected: storing only the moves made, replayed over the defaults. A change of the defaults would then
  reorder an arranged card in ways nobody chose.
- Rejected: hiding the head while editing. The card would need it back as it is pulled down.
