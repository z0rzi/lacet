---
category: bug
size: S
triage: ready-to-implement
priority: next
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

**Triage, 2026-12-10.** Confirmed in the code: a pack's completion calls `complete`, whose
`batches.settle` closes the batch and runs `releaseFinished` at once, dropping the trail's finished
progress entries; the registry `reload` started beside it is not awaited. Until it lands,
`offlineStatusForTrail` sees the pack `incomplete` in the registry with no live tracking, counts it
`stalled`, and reports `failed`. No other Ticket covers it.

## Brief

**Summary:** the end of an offline download never shows Failed for a moment.

**Current behaviour:** when a trail's last pack completes, the badge reads `⚠ Failed` (and Trail
actions offer `Retry download`) for under a second, until the registry reload lands and the badge
reads `✓ Offline`. No failure is logged.

**Desired behaviour:** from the last percentage to `✓ Offline`, the badge and the actions menu never
pass through the failed state. A pack that really failed or was left `incomplete` by a kill still
reads Failed, as today.

**Key interfaces:**
- `offlineStore` (`complete`, `releaseFinished`, `reload`): a finished pack's progress is released
  only once the registry holds it complete, or the status treats it as complete until then
- `offlineStatusForTrail`: unchanged rule for stalled packs

**Acceptance criteria:**
- [ ] A completion whose registry reload is still pending reports the trail downloading or offline, never failed (unit-tested)
- [ ] A pack `incomplete` in the registry with no live tracking and no completion this session still reports failed (unit-tested)
- [ ] A completion whose reload rejects does not leave the trail failed once a later reload lands (unit-tested)
- [ ] Device: across the end of a two-layer download, the trail sheet's badge goes from `⬇ 99%` to `✓ Offline` with no `⚠ Failed` in between
