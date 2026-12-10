---
category: idea
size:
triage: needs-triage
priority: later
origin: owner
filed: 2026-12-10
blocked_by: []
---
# T-176: an activity holds photos, taken during the hike or added from the gallery later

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
