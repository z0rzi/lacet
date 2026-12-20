---
category: idea
size:
triage: needs-human
priority: later
origin: owner
filed: 2026-11-09
from: "field notes, hike of 2026-11-08"
blocked_by: [T-176]
---
# T-88: floating button that opens the camera app

Owner idea. A floating camera button on the map, for a quick photo during a hike. A setting hides
it.

Widened in the brainstorm of 2026-11-25 to 2026-11-28 (parked as T-132). The owner sees one button
with two uses:

- **While recording**: it takes a photo, which is attached to the activity with its position. No
  QR detection runs then.
- **When not recording**: it scans a QR code, to pair the phone with a website (T-135): download a trail drawn on a computer, or send the phone's activities to a computer for
  one session.

Found in the conversation, not checked in code:

- A photo needs no camera view in the app: the system camera can be launched and hand the picture
  back.
- A QR scan could go through the phone's own camera and a link that opens On Foot, but the owner's
  phone (OnePlus Nord) does not read QR codes from its default camera, so the scan has to be in the
  app.
- The two uses are separate pieces of work: the photo stands alone, the QR scan is worth nothing
  before the website exists.

Neighbours (scan of 2026-11-28): T-27 (pictures on trails) needs the same photo storage, and this
would be its first instance; photos were set out of scope twice in archived specs (trails-add-gpx,
activities-list-and-view). T-87 edits `src/map/MapControls.tsx`, where the button would sit. In
T-132, photos would be a section of the activity's details.

**Note, 2026-12-10** (scan for T-176). T-176 takes the photo itself: storage, attaching it to the activity with its position, showing it, and gallery photos added later. This Ticket keeps the button and its QR scan, and waits on T-176 for the photo use.

**Note, 2026-12-20** (owner, triage of T-176). T-176 is now photos added from the gallery only. Taking a photo during a recording and attaching it with its position is back here, on the storage T-176 builds.

## Waiting on

The owner's decision to do it: a parked idea.
