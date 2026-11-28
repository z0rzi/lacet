---
category: idea
size:
triage: needs-human
priority: later
origin: owner
filed: 2026-11-28
blocked_by: []
---
# T-135: a website to draw trails on a computer, and transfer between phone and computer

Owner idea (brainstorm of 2026-11-25 to 2026-11-28, parked as T-132), for later. A website beside
the app:

- **Draw a trail on a computer**, where it is more comfortable, then get it onto the phone: the
  phone scans a QR code shown by the site and downloads the GPX.
- **See one's activities on a computer**: the phone scans a QR code and sends its activities to
  the site for one session.

The scan is T-88's use of the camera button when no recording runs.

Said in the conversation, not decided: this is a second product with its own backend, the app's
first server, and the first time location history would leave the phone. Today nothing does: the
debug log never records coordinates, and the app is built to work without a network.

Neighbours (scan of 2026-11-28): T-20 (create a trail on the map) is the same want inside the app;
the owner ruled them two Tickets (2026-11-28). T-11 (GPX export) gives the writer that sending
activities needs, and already gets a file out by the share sheet. T-124 (Strava) is the other first
upload of a track, with the same undecided shape: a client seam in `src/architecture/seams.ts`, the
net port. T-24 and T-16 touch the import route a downloaded GPX would enter
(`src/trails/importTrail.ts`); T-10 is where a trail edited on the computer would land.

## Waiting on

The owner's decision to do it: a parked idea.
