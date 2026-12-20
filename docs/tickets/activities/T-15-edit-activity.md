---
category: enhancement
size: M
triage: ready-to-implement
priority: next
origin: owner
filed: 2026-10-26
blocked_by: []
---
# T-15: an edit button on activities

Owner idea. Rename an activity and change its effort.

**Note, 2026-11-28** (scan for T-132). T-132 (features) turns the save form into a list of fields from a registry and makes effort optional. An edit form should be that same list, so this waits for T-132's fields or is built with them.

**Triage, 2026-12-20.** Promoted by the owner: no longer a parked idea. What it waited for has landed: the save
form is a list of fields (T-132), and rating, weather, companions and tags are fields of it (T-157, T-158,
T-159), none of which can be corrected once an activity is saved. The activity's ⋯ menu still holds "Delete
activity" alone. The owner ruled that the sport is edited too. Neighbours: T-196 puts a rename on the same
chips, T-174 puts them on the start sheet, T-145 cuts the track.

## Brief

**Summary:** a saved activity is edited from its ⋯ menu, through the save form filled in, every field, the
sport included.

**Current behaviour:** the activity's ⋯ menu holds "Delete activity" only. A saved activity's name, sport and
fields cannot be changed.

**Desired behaviour:**
- "Edit activity" in the activity's ⋯ menu, wherever that menu shows, above "Delete activity".
- It opens the save form's fields with the activity's stored values: its name, its sport, and each field of a
  feature that is on. A field whose feature is off is not shown and keeps its stored value.
- Saving stores the changes, and the activity's card, its list row and its family's list show them at once.
  Leaving without saving changes nothing.
- A name the walker never typed is the default name for its sport: it follows a change of sport. A typed name
  stays.
- A changed sport moves the outing to that sport's Personal curve, and its card reads pace or speed as that
  sport does. Nothing else of the activity changes: not its track, its times, its distance or its linked trail.
- A write that fails leaves the form as typed and says so.

**Key interfaces:**
- `ActivityForm`: shared by the save screen and the edit screen, given the values to start from
- `activityActionItems`: gains the edit item
- `ActivitiesRepository`: an update of a saved activity's name, sport and field values, its names fields included
- The trail's edit screen: the existing shape for the route, the header and leaving

**Acceptance criteria:**
- [ ] Goes through `/to-spec`: the spec carries `## Existing shape` (the trail's edit screen, the save form) and `## Failure modes` (a failed write, an activity deleted meanwhile, an edit opened while a recording runs, a feature switched off)
- [ ] The edit form shows the stored value of every field whose feature is on
- [ ] A changed name, rating, set of companions and set of tags are stored, and the card and the list row show them without a relaunch
- [ ] A field whose feature is off keeps its stored value through an edit
- [ ] After a change of sport the activity counts among the new sport's outings for the Personal curve, and no longer among the old one's
- [ ] A default name follows a change of sport; a typed name does not
- [ ] Leaving without saving changes nothing, and a failed write leaves the form as typed
- [ ] `npm run verify` green
- [ ] Device: "Edit activity" on a `DEVCHECK` activity's card changes its name and its rating, and the card shows both after Save

**Out of scope:**
- Cutting the track (T-145)
- The activity's date, times and linked trail
- An edit reaching Strava (T-124)
