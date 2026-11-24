---
category: enhancement
size:
triage: needs-triage
priority:
origin: owner
filed: 2026-11-24
blocked_by: [T-11]
---
# T-124: post the hike to Strava automatically when it is finished

The owner wants a finished hike on their Strava account without a manual step: once a recording
is finished and saved as an activity, the app uploads it.

Nothing of this exists today. No Strava, upload, OAuth or account code is in `src/` or mentioned
in `docs/`. The app has no track-file export either. The only sharing is the debug log's
`Share.share` (`src/settings/LogList.tsx:51`).

What it would take (supposed from the code, not designed):

- connecting a Strava account from Settings (OAuth) and storing the token securely;
- an on/off toggle in Settings;
- writing the activity as a file Strava takes (GPX, TCX or FIT);
- the upload after the save, and a retry when the phone is offline or the upload fails;
- probably a new seam in `src/architecture/seams.ts` for the Strava client.

Found by the scan on 2026-11-24:

- **Order, the owner's ruling:** T-11 (GPX export) comes first and this Ticket builds on its
  GPX writer, the new code beside `src/data/trails/gpx/parse.ts`. That makes GPX the likely
  upload format.
- **Where to trigger it:** `finishRecording` (`src/recording/recordingController.ts:319`) runs
  inside the controller's `exclusive` queue. An upload awaited there would hold up every later
  controller operation, the way T-117's delivery that never settles does. The upload starts
  after the save instead, from `saveRecording` (`src/recording/mapRecording.ts:39`) or the
  activities layer.
- **Existing shape:** the offline download already does "an automatic network action, a
  Settings toggle, a retry". It has the net gate in `src/net/gate.ts`, the mobile-data consent
  in `src/map/offline/downloadConsent.ts`, and a failed state with Retry. T-86 has the same
  shape. A retry once the phone is back online needs the connectivity port's `subscribe`, which
  is listed as future work (`docs/specs-archives/2026-08-26-onfoot-rn-offline-connectivity-design.md:224`).
- **Still open:** whether a rename or edit after the upload (T-15) reaches Strava, and whether
  a retry runs in the background, where the battery managers of T-111 kill it.
