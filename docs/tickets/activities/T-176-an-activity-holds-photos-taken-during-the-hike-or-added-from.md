---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-10
blocked_by: []
---
# T-176: a saved activity holds photos, added from the gallery

Owner idea (2026-12-10): photos belong to an activity. Two ways in: a photo taken during the hike,
attached with its position (T-88's "while recording" use), and photos added later from the phone's
gallery to a saved activity.

Found by the scan of 2026-12-10, not checked in code:

- T-88 (the floating camera button) held the photo-during-the-hike use; this Ticket takes the photo
  itself (storage, attaching to the activity, showing it), and T-88 keeps the button and its QR
  scan, blocked by this one.
- T-27 (pictures on trails) needs the same photo storage: this would be its first instance.
- Photos were set out of scope twice in archived specs (trails-add-gpx, activities-list-and-view).
- Since T-132 the activity's details are a list of sections (T-160): photos would be one.
- A gallery photo carries its own time and, often, its position: whether it is placed on the track
  by time or by position is open.

**Triage, 2026-12-20.** The owner decided to do it, the gallery first: this Ticket is photos added from the
phone's gallery to a saved activity. Taking a photo during a hike comes after, in T-88. Nothing in the app stores
or shows a photo today.

## Open decisions

- Settled (owner, 2026-12-20): wanted; photos added from the gallery to a saved activity come first, a photo taken during a hike follows with T-88.
- What is stored: a copy of the image in the app, which survives a deletion from the gallery and takes space, or a reference to the gallery's own: *worth more brainstorming*
- Where a photo sits on the track: by its own position, by its time against the recording's, or nowhere when it has neither: *worth more brainstorming*
- What shows it: a section of the activity's card, a mark on the map, or both, and what a tap on one opens: *worth more brainstorming*
- Whether photos are proposed from the hike's time span, or picked one by one: *fine for grilling*
- What goes with a photo removed from an activity, and with an activity deleted: *fine for grilling*
- Which permission the gallery asks for, Android's photo picker needing none: *fine for grilling*
- Storage left usable for pictures on trails (T-27) and photos taken during a hike (T-88): *fine for grilling*
