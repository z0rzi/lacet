---
status: open
blocked_by: []
---
# 01: what is under a card's title is a list of sections

**What to build:** the trail, recording and activity cards draw everything under their fixed frame from an ordered list of sections, looking as they do now. Features declare their sections as data (code, what the subject must have) and give each one's component in their components file: the ahead lines, the description, who was there. Stats and the linked activities, the "View linked trail" button at its top, are declared in the same shape beside the card and belong to no feature. One function gives the layout of a card for a sport, the defaults being today's order. One pure resolver, written test first, takes the sport, the card, the switches and the facts about the subject, and gives the sections to show. One shared component draws them, each in its own error boundary, which is the existing boundary made to take what it draws and how it logs. Ahead gets its switch in Settings. The elevation graph stays as it is drawn today, above the frame.

- [ ] The resolver gives, with the defaults: Stats, description, linked activities on a trail; ahead lines, description on a recording along a trail with elevation; Stats, description, who was there, linked activities on an activity with a linked trail (tested, for every sport)
- [ ] The resolver leaves out a section whose need the subject cannot meet (ahead lines with no trail, or along a trail with no elevation; linked activities with no linked trail) and keeps one that is only empty (a trail with no description) (tested)
- [ ] A feature turned off has its sections in no card: Ahead, Description (a trail's description included) and People (tested)
- [ ] Rendered, each card shows its sections in the order above, and an empty section draws nothing and leaves no gap
- [ ] A section made to throw leaves the other sections rendered and writes one `warn` line naming the section and the card; showing another subject tries it again (tested)
- [ ] The root error boundary shows and logs what it did before, and there is one boundary class
- [ ] Ahead shows its switch on the Features page; Elevation and Pace do not yet (tested)
- [ ] Every section a feature declares has a component, and no component lacks its declaration (tsc or a test goes red otherwise)
- [ ] What an activity shows no longer gives the names for a card; the family's rows keep the description and the "with" line
- [ ] The declarations load no component: the data layer's gate and the cycle gate are green, with no new exemption
- [ ] The existing tests on when the Personal curve is read pass unchanged
- [ ] The features doc describes sections, their needs, the layouts, the resolver and what a new section touches; the debug-log doc has the new `warn` line
- [ ] `npm run verify` is green
