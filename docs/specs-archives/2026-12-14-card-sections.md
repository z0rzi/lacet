---
date: 2026-12-14
closes: [T-160]
---
# A detail card is built from sections, one of them its head

From T-160 (owner, 2026-12-07 and 2026-12-08), cut from T-132. The test seams and the head of a card
with no elevation data were agreed on 2026-12-14. Terms are the glossary's: **Feature**, **Section**,
**Head**, **Card**, **Figure**, **Companion**, **Sport**, **Family**. ADR 0005 holds: a sport is
settings, never a branch.

## Problem Statement

The walker cannot choose what a card shows. The trail, recording and activity cards each name their
content one by one, in code, and the collapsed card can show the elevation graph or nothing.

It already shows in Settings: Elevation and Ahead are listed as features, but have no switch, since
turning them off would change nothing. A walker who does not care for the graph has it on every card.
And each feature to come (splits, kcal) would be written by hand into three cards.

## Solution

Each card draws its content from an ordered list of sections, one of them its head, the block the
collapsed card shows. Today's lists are the defaults, so a card looks as it did.

Two things the walker sees are new. Elevation and Ahead get their switch: turned off, a feature leaves
every card, and the next section that can be a head takes the graph's place. And a recording with no
trail shows an empty graph from its first second, where the card used to grow when the first points
came.

Choosing the order, the head and what is hidden comes next, in T-161, on these lists.

## User Stories

1. As the walker, I want the trail, recording and activity cards to show the same content in the same order as before, so that the update costs me nothing.
2. As the walker, I want the collapsed card to show the elevation graph as before, so that I read the relief at a glance.
3. As the walker, I want to turn Elevation off, so that the graph leaves my cards when I do not care for it.
4. As the walker, I want to turn Ahead off, so that the recording card does not tell me what is left when I would rather not know.
5. As the walker, I want a feature turned off to leave all three cards at once, so that I set it in one place.
6. As the walker, I want a feature turned on again to come back where it was, so that trying the switch is free.
7. As the walker with Elevation off, I want the collapsed card to show the next useful block, so that it still tells me something.
8. As the walker recording along a trail with Elevation off, I want the distance and time to the trail's end on the collapsed card, so that I need not open it.
9. As the walker looking at a trail with Elevation off, I want its distance, gain and loss on the collapsed card, so that I can compare trails without opening each.
10. As the walker looking at a saved activity with Elevation off, I want its first row of figures on the collapsed card, so that I see the outing at a glance.
11. As the walker, I want the card to collapse to its pip row when nothing can be its head, so that it takes no room for nothing.
12. As the walker, I want the head to grow to its full form in place when I pull the card up, so that nothing jumps or changes place under my finger.
13. As the walker, I want the map's buttons to sit just above the collapsed card whatever its head, so that none is covered.
14. As the walker, I want the map's buttons not to move while I only look at the map, so that I tap what I aimed at.
15. As the walker starting a recording with no trail, I want the graph's place held from the start, so that the card does not jump when the first points come.
16. As the walker starting a recording with no trail, I want the empty graph to say it has no elevation yet, so that I do not take it for a fault.
17. As the walker looking at a trail or an activity with no elevation data, I want its first figures on the collapsed card, so that a file without altitudes still tells me something.
18. As the walker, I want the ahead lines only when I record along a trail, so that no card shows a block that can never fill.
19. As the walker off the trail, I want the ahead lines to say so in place, so that the card keeps its layout.
20. As the walker, I want the title, the badges and the actions menu always in the same place under the head, so that I find them on any card.
21. As the walker, I want to open the linked trail and any activity of its family from the card as before, so that I can move between outings.
22. As the walker, I want to read who was on an outing on its card, under its description, as before.
23. As the walker, I want a trail's description on the recording card set apart from the live lines as before, so that I do not read it as live.
24. As the walker, I want the open card to fit its content and scroll past 80% of the screen as before, so that the map stays visible.
25. As the walker, I want one faulty block to leave the rest of the card working, so that I can still use it and end a recording.
26. As the walker with a large font, I want the head whole on the collapsed card, so that its text is not cut through the middle.
27. As the walker using a screen reader, I want only what the collapsed card shows to be read, so that I do not hear hidden rows.
28. As the walker, I want the route to keep its slope colours and the ahead lines their times with Elevation off, so that a switch hides a block and breaks nothing else.
29. As the walker, I want the walking times read only while I can see them, so that the battery is not spent on a hidden block.
30. As the owner reading the debug log, I want a section that failed named in a warning, so that I find the fault from a field report.
31. As an agent building T-161, I want one function that gives a card's layout for a sport, so that reading the walker's choices is a change in one place.
32. As an agent building T-161, I want an empty section kept and an impossible one left out, so that the edit mode lists the right ones.
33. As an agent building T-162, I want Stats to be a section that shows its first row as a head, so that choosing its tiles changes its content only.
34. As an agent building T-164, I want a new section to be a declaration, a component and a place in the layouts, so that splits touch no card.
35. As an agent, I want the choice of head and sections to be pure, so that I can test every case with no screen.

## Implementation Decisions

### What a section is

- A section has a code, the feature it belongs to or none, what its subject must have for it to ever
  have data, and, when it can be a head, its fixed height.
- **A feature declares its sections as data**, in its declaration, beside its fields. Its components
  file gives the component of each. The declaration still loads no component, and imports no type that
  reads the field values back, which would close a cycle: what a subject must have is a name from a
  short list of facts, not a function over an activity.
- The shape of a feature's components moves out of the leaf the declarations import, since a section's
  component takes the card's subject (a trail, an activity, a recording), whose types come from the
  field registry.
- The graph's own kind of component, with its height, goes: the elevation graph is a section like the
  others.
- **Two sections belong to no feature**, Stats and the linked activities. They are declared in the same
  shape beside the card, and no switch removes them.

| Section | Feature | Needs | Can be a head, showing |
|---|---|---|---|
| Elevation graph | Elevation | elevation, or a recording with no trail | yes, all of it, 62 dp |
| Ahead lines | Ahead | a recording along a trail with elevation | yes, its first line |
| Stats | none | a trail or a saved activity | yes, its first row of tiles |
| Description | Description | nothing | no |
| Who was there | People | a saved activity | no |
| Linked activities | none | a trail, or a saved activity with a linked trail | no |

- The activity card's "View linked trail" button is the top of the linked activities section: it sits
  there today and needs the same thing.
- Stats is not on the recording card: the pill carries the figures, and a recording gets tiles with
  T-162.

### The layouts

- One function takes the sport and the card, and gives the card's head and its ordered sections. Every
  sport gets the same defaults today. The sport is a parameter from the start because T-161 stores
  choices per sport; nothing compares it to a code.
- The sport is the activity's, the recording's, or the trail's intended sport.

| Card | Head | Then, under the title |
|---|---|---|
| Trail | graph | Stats, description, linked activities |
| Recording | graph | ahead lines, description |
| Activity | graph | Stats, description, who was there, linked activities |

### The resolver

One pure function takes the sport, the card, the feature switches and the facts about the subject. It
gives the head, or none, and the other sections in order.

1. A section of a feature turned off is out.
2. A section whose need the subject can never meet is out.
3. A section that is only empty stays. It draws its own empty state, which for the description and the
   linked activities is nothing at all, as today.
4. The head is the layout's head when it is still in. Otherwise it is the first section still in that
   can be a head. Otherwise there is none.
5. The head is taken out of the others, so nothing shows twice.

**A trail or a saved activity with no elevation** follows rule 4 (owner, 2026-12-14): Stats is its
head. This is the one default card that changes: it rested on its pip row alone, and Stats was under
the title. A recording along such a trail has no head, as today.

### What the card draws

- From top to bottom: the pip row, the head, the fixed frame, the other sections, and the nav row pinned
  at the bottom. The frame is the title row and what is under it today (the badge row, or the download's
  progress, or the recording's trail summary). It is never a section.
- The three cards keep their own frame. The list of sections under it is drawn by one shared component.
- A section's component is given the card's subject and the card's few actions (show an activity, show
  the linked trail). It reads from them what it needs.
- An empty section leaves no gap behind it.

### The head's heights

- **At rest** the card is the pip row, the head's fixed height and the gap under it, as it is with the
  graph today. With no head it is the pip row alone, at its full touch height.
- The fixed height is known without laying anything out, so the map's controls and the camera never wait
  on a measure and never move while the walker looks on. A head made of text gives its height from the
  phone's font scale: one line for the ahead lines, one row of tiles with one-line labels for Stats. A
  longer line is cut, never wrapped into the fixed height.
- **Open**, the head takes its full height, measured as the details are, and the details start under it.
  The open height counts the head's full form, up to the 80% cap.
- The full form is always laid out, its top being what the collapsed card shows. Pulling the card up
  uncovers the rest with the pull; nothing is laid out again and nothing changes place. What is uncovered
  never lies under the nav row.
- The head stays pinned above the scrolling details, as the graph is.
- What the crop hides is out of the accessibility tree while the card is collapsed.
- The card still follows its content's height open or collapsed, save under a finger (T-122).

### Two sections that needed the card open

- **The elevation graph draws with no profile**: an empty plot of the same height reading "No elevation
  yet". Only a recording with no trail reaches it. The puck, the scrub and the labels come with the
  profile.
- **The ahead lines read the Personal curve and the Form only while they are seen.** In the details that
  is while the card is open on the visible Map, as today. As the head it is whenever the Map is visible.
  The card tells each of its parts whether it is shown; the section asks as it does today.

### A feature turned off

- A switch shows for a feature that has a field or a section. Elevation and Ahead get theirs; Pace waits
  for its figures (T-162).
- It hides sections and stops no computation: the route keeps its slope colours, the ahead lines their
  times, the graph's profile is still derived.
- **Description off now hides a trail's description too**, on the trail and recording cards: it is the
  same section on the three cards. The trail's form still asks for it and nothing stored is lost.
- **Elevation off leaves the height climbed and descended** in Stats and in the pill: they are figures,
  and T-162 takes them out.

### The field registry gives way

- What an activity shows no longer gives its names: the People section reads them. It keeps the badges,
  the "with Ana, Ben" line and the description, which the rows of a family's list show.
- The trail's and the activity's description texts become one component, the Description section, set
  apart on the recording card.

### A section that throws

- Each section, the head included, has its own error boundary. It draws nothing in the section's place
  and writes one `warn` line naming the section and the card. A head that throws keeps its place, blank:
  the card does not move.
- It is the existing error boundary made to take what it draws and how it logs, not a second one. The
  rule that a render error may log its message and stack keeps covering one file.
- Showing another subject tries the section again.

### Storage

Nothing new is stored. The switches are already kept by feature code.

### Documentation

- The features doc: sections in a declaration and in a components file, the facts a section can need,
  the layouts and the resolver, the touch-list row for a new section, the two sections of no feature.
- The debug-log doc: the new `warn` line, and that a recording's curve is also read with the card
  collapsed when the ahead lines are its head.

## Testing Decisions

A good test states what a card shows for a subject and a set of switches. None asserts which file holds
a section or how the card crops it. Three seams, agreed with the owner on 2026-12-14:

- **The resolver** (new, pure, written first; prior art: the field registry's tests). Each card's
  defaults, in order. Each section's need, met and not met. Elevation off on the three cards: Stats,
  the ahead lines, or nothing for a recording with no trail. Elevation and Ahead both off on a
  recording: no head. A head never listed twice. A trail with no elevation: Stats. An empty section
  kept. The same result for every sport.
- **The map card, rendered** (existing test). The sections of each card in order. The empty graph of a
  recording with no point. A section made to throw: the others still there, one `warn` line. The curve
  read with the card collapsed when the ahead lines are the head, not read when the Map is covered, and
  every existing case on the curve kept.
- **The card's heights** (existing pure tests). Rest and open heights with no head, with a head that
  does not grow, with one that does, and at the cap. Every expected height of today kept.

Also extended, at their existing place: which features show a switch (the feature list), what an
activity shows (the field registry), and the components list, where every declared section has its
component. `npm run verify` is green.

On the phone, once, in the final check: the three cards against screenshots of the build installed
before; Elevation off on each card, with the controls above the collapsed card; Elevation and Ahead
both off; the empty graph at the start of a recording; a trail with no elevation.

Only the user can judge: how opening a card feels when its head grows, the scrub and the drag on the
graph, and whether the cropped Stats and the empty graph look right in both themes.

## Existing shape

- **The fields** are the closest shape: declared as data by a feature, gathered by the feature list,
  resolved against the switches by pure functions, drawn by the screens by kind. Sections follow it: the
  same declaration, the same "on" rule, a resolver beside it.
- **The elevation graph's entry in the components list** is the first component a card takes from a
  feature. It becomes the general case, and the special one goes.
- **The card's rest and open heights** already take a graph's height as a number. They take the head's.
- **Extracted to be shared**: the list of sections under the frame, written three times today; the
  description, written twice; the error boundary, about to be.
- **Not shared**: the cards' frames. They hold different things (a download's progress, a sport's pencil,
  an actions menu) and already share their rows.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| A section throws while rendering | Nothing in its place, the rest of the card works, one `warn` line | Show another subject, or come back to this one |
| The head throws | Its place is blank, the card keeps its height and still opens | The same |
| The frame throws | The root error boundary, as today | Try again |
| A recording with no altitude yet, or none at all | The empty graph, "No elevation yet", in place | Fills when altitudes come |
| A trail or an activity with no elevation | Stats as the head, no graph | None needed |
| Every feature that can be a head is off, on a recording | The card rests on its pip row and still opens | Turn one on in Settings |
| The preferences fail to load | Every feature on its default, the default cards, as today | The next launch |
| The read of the Personal curve fails while the ahead lines are the head | Their times on the curve held or the formula alone, as today | The next time they are shown |
| A drag is cancelled, or the content changes under the finger | The card settles on a snap point, as today | None needed |
| A very large font | The head's height follows it; a line too long is cut while collapsed, whole once open | Open the card |

Offline and permissions: no section reads the network or asks for a permission. With location denied, a
recording with no trail keeps its empty graph, and the pill says why, as today.

## Out of Scope

- Editing the order, the head or what is hidden, and storing it: T-161.
- Choosing the Stats tiles, tiles on the recording card, gain and loss leaving with Elevation: T-162.
- Splits: T-164.
- A head whose full form may be taller than the card: see below.

## Further Notes

- **For T-164**: the head is pinned, which suits the three heads of today, all far under the cap. Splits
  as a head "open it shows them all" can be taller than the card, so T-164 has to say how that head
  scrolls.
- Rejected: hiding the fallback from cards with no elevation, to keep them as they are. It would put a
  second rule in the resolver for cards that then show nothing at rest.
- Rejected: choosing another head when the head throws. The card would change height while watched.
