---
category: bug
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-12-07
from: T-66
blocked_by: []
---
# T-156: the badge reads Failed for a moment when an offline download completes

Seen in the T-66 device check of 2026-12-07 (release build of `ffb2ca1`, branch `T-66`), a
`DEVCHECK` trail of 12 km downloaded with Default and Satellite ticked (~117 MB). The trail sheet's
badge, polled every ~0.8 s, rose from `⬇ 6%` to `⬇ 99%`, then read `⚠ Failed` with no
`Downloading` line at 17:56:48.844, then `✓ Offline` at 17:56:49.507. The debug log holds
`map` `offline download complete` at 17:56:49.727 and no `download failed` entry. In another run,
Trail actions opened just before the download ended offered `Retry download | Edit offline map |
Remove offline map`, the menu of a failed download, not `Cancel download`.

Likely cause, read from the code and not proven: when the last pack completes, its live progress
is dropped at once (`releaseFinished` on T-66's branch, `clearProgress` on `master`), while the
registry `reload` that follows is still pending. For that moment `offlineStatusForTrail`
(`src/map/offline/status.ts`) sees a registry pack in state `incomplete` with no live tracking and
counts it as `stalled`, so it reports `failed` until the reload lands. On `master` the same happens
mid-download each time one pack of several completes; T-66 leaves it only at the end.

To reproduce: select a `DEVCHECK` trail long enough for a download of 15 s or more, at a place
not yet cached, tick two layers, Apply, and poll `devcheck labels` on the trail sheet across the
end of the download.
