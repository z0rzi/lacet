---
category: bug
size: M
triage: needs-grilling
priority: later
origin: agent
filed: 2026-11-26
from: "[[2026-08-24-onfoot-rn-offline-maps-design]]"
blocked_by: []
---
# T-130: a download that loses the network stays at its percentage with no failure and no hint until the network returns

Seen on 2026-11-26, release build of `40cd38c`, in the T-104 device check. A Default + Satellite
offline map of a 400 m test trail was started with Apply, and airplane mode went on about 1 s
later. For 4.5 minutes the trail card read "⬇ 4%" and "Downloading Default, Satellite · 4%", and
the debug log held nothing. Airplane mode off: 25 %, 41 %, then "✓ Offline" about 25 s later.
Mapbox waited and resumed on its own. Its error callback never fired. A download started while
offline is refused at once ("You're offline", `warn error download refused, offline`). Evidence:
`.scratch/device-checks/2026-11-26/08-t104-airplane-4min.png`, not kept in the repo.

Expected, by the offline-maps spec §6 (`docs/specs-archives/2026-08-24-onfoot-rn-offline-maps-design.md`):
"Download error (dropped connection) → `error` state → `⚠ Failed` badge + tap-to-retry
(`resumePack`). No forever-spinner." The connectivity spec counted on the same callback ("Mapbox's
error callback fires → the pack enters the existing `failed` state") and left live mid-download
connectivity monitoring to future work. So a walker who starts a download at the trailhead on
poor signal sees a percentage that never moves, with no reason given. The `⚠ Failed` badge and
the "Offline map failed" toast (hiking-ux D40, fired from `batches.settle(id, true)`) cannot be
reached by a network drop.

Where it lives: `track` in `src/map/offline/offlineStore.ts` (progress, the `failed` mark) and the
adapter's `subscribe` in `src/map/providers/mapbox/offline.ts`. Detecting the stall could come
from the net port (`src/net/`, which has no live `subscribe` yet) or from progress that stops
moving. A new offline port member has to be required on every provider (ADR 0002). One design
point for the spec's Failure modes: once the store marks a pack failed it stops tracking it
(`offlineStore.ts:69-73`), while Mapbox resumes by itself when the network returns, so a failed
toast can be followed by a native completion nobody is tracking.

Scan, 2026-11-26, not yet ruled: T-66 (the percentage going backwards in a two-layer download)
folds in, with the same store path (`track`, `setProgress`, `offlineStatusForTrail` in
`src/map/offline/status.ts`). Close calls, not folds: T-87's `@rnmapbox/maps` bump (whichever lands
second checks the drop again), T-124 (it would reuse a net-port `subscribe`), and T-122's
criterion that an open card changes its content correctly.

**Triage, 2026-12-10.** T-66 landed on its own (9cb5d96), so its decision is gone. T-141 (MapLibre) changes what an offline pack and its events are; this work is Mapbox-specific until it lands.

## Open decisions

- Settled (owner, 2026-11-26): it is wanted, as one M piece, to grilling.
- What the card says while the network is gone: `⚠ Failed` with Retry, as §6 ruled, or a waiting state ("waiting for network") that clears itself when Mapbox resumes: *worth more brainstorming*
- How the stall is detected: a live `subscribe` on the net port, progress that stops moving for a time, or both; and what a new offline port member means for every provider (ADR 0002): *fine for grilling*
- What happens when Mapbox completes a pack the store already marked failed and stopped tracking: *fine for grilling*
