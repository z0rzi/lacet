---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-02
blocked_by: []
---
# T-145: a saved activity can be trimmed, for a recording left running on the drive home

Owner, 2026-12-02: "It does happen to me sometimes that I forget to stop a hike and then I just
take my car and come home, and only when I arrive home I realize that I was recording during this
whole time." The saved activity then carries the drive: its distance, duration, pace and track are
wrong, and the only way out today is to delete it.

Wanted: cut the unwanted part off a saved activity by hand. No detection of the car leg (owner's
ruling, 2026-12-02): the user picks where the activity ends.

Why it matters beyond the activity's own stats: the Personal factor's history (`historyFactor`,
the median over the 5 most recent saved activities of 2 km or more, `src/recording/personalFactor.ts`)
reads saved activities, so one with a car leg looks very fast and skews the moving time. T-131
makes that history per sport and T-144 replaces it with a learned curve; both read the same saved
activities, so a trimmed activity corrects them for free.

Found in the code (2026-12-02):

- An activity row (`activities` in `src/data/db/schema.ts`) stores its `geometry` and an
  `overviewGeometry`, and derived values beside them: `distance_meters`, `duration_seconds`,
  `elevation_gain_meters`, `elevation_loss_meters`, `started_at`, `ended_at`, `start_lat`/`start_lng`.
  A trim rewrites the geometry and recomputes every one of them; `metricsForSegments`
  (`src/data/geo/metrics.ts`) computes distance and elevation from segments, and
  `src/data/db/overviewTable.ts` fills an overview.
- The activity's ⋯ menu (`activityActionItems`, `src/activities/activityActions.ts`) holds only
  "Delete activity". T-11 adds "Export GPX" there and T-15 an edit button.

Separate from T-15 (rename and effort, which waits on T-132's field list): trim works on the track,
not on a field (owner's ruling, 2026-12-02).

**Triage, 2026-12-10.** T-144 learns from the faster half of recent outings: an untrimmed car leg makes an outing look fast, so it is always kept. Trimming now protects the moving time too. T-15 no longer waits on T-132, which landed.

## Open decisions

- Whether the start can be cut too, or only the end: *fine for grilling*
- How the cut point is picked: a handle on the map's track, on the elevation graph, or a time: *fine for grilling*
- Whether the original track is kept (undo) or the trim is destructive: *fine for grilling*
- Where the trim is reached: an item in the activity's ⋯ menu, or the save screen as well: *fine for grilling*
- A recording made of several segments (pause and resume): what a cut inside or between segments does: *fine for grilling*
- The spec's Existing shape (the ⋯ menu's items, the repository's write path, `metricsForSegments`) and Failure modes sections: *fine for grilling*
