---
status: open
blocked_by: [04]
---
# 05: the recording's card has a title line, and its pencil changes the sport

Spec: Implementation Decisions, "Starting, and changing the sport" (the sheet in edit form, a trail
switch) and "Where it shows" (the title line); Failure modes, "The write of a changed sport fails".
Existing shape: marking a session's linked trail.

**What to build:** the recording card's details open on the title line, while recording or paused,
with or without a followed trail: the sport's title form in the accent colour, "along <trail>" when
one is followed, and a pencil. It replaces today's "Along <trail>" line, and a recording with no
trail now has details. The line's text is a pure function. The pencil opens the start sheet in edit
form, on the session's sport; choosing one changes the session at once and closes the sheet. The
change goes through the recording's serial queue, writes the session row through a repository
method, then the store, logs the old and the new sport, and stores the last sport used. Selecting
another trail while recording changes the trail followed and never the sport.

- [ ] Test-first: the title line reads "Hiking along <trail>" with a trail and "Hiking" without, for each sport's title form
- [ ] Changing the sport writes the session row and the store's session, and nothing else of the session changes
- [ ] A failed write leaves the store's sport as it was and logs a `warn` line
- [ ] Marking or switching the linked trail leaves the session's sport as it was
- [ ] The change is logged with both sports and no coordinate
- [ ] The pencil is an icon button with an accessibility label
- [ ] `npm run verify` green
