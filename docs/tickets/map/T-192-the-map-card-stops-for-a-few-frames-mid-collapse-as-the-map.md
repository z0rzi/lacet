---
category: bug
size:
triage: needs-investigation
priority:
origin: owner
filed: 2026-12-18
blocked_by: []
---
# T-192: the map card stops for a few frames mid-collapse as the map buttons appear

Owner, 2026-12-18, of the flick down from open: "as the buttons disappear, it looks like the card
pauses its contracting and resumes afterwards". Owner's guess, unchecked: the card tries to fit all
its content before contracting.

**Seen on a recording** (the one of T-191: scrcpy, 60 fps, 30 s of flicks on an activity's detail
card). Card top in screen pixels of 2400, one frame per ~16.7 ms:

| frame | 1105 | 1106 | 1107 | 1108 | 1109 | 1110 | 1111 | 1112 | 1113 | 1114 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| top | 576 | 664 | 744 | **744** | 1272 | 1568 | **1568** | **1568** | 1952 | 2000 |

The card holds for 2 frames, then for 3 (~50 ms), each time jumping on by what it would have
covered meanwhile. The map keeps drawing new frames through both holds, and the floating map
controls (3D, layers, play) appear on frame 1112, inside the second hold. Expected: the card
moves on every frame.

**Supposed, not checked.** A time-based animation that jumps after a hold while the map, drawn on
its own thread, keeps going fits React Native's UI thread being blocked for those frames, by the
render that follows the card's open state flipping (`useSheetOpen`, `src/map/useSheetOpen.ts`, which
re-renders `MapInfoSheet` and its details) and by the map controls mounting or showing
(`HideableOverlay`, `src/map/HideableOverlay.tsx`). Not ruled out: the owner's guess, a layout of the
card's content during the collapse.

T-191 is the other release-time symptom of the same recording; they may share a cause.

## Investigation (2026-12-18)

Diagnosed by an agent; the instrumented builds are gone and the phone runs a clean one. Loop: 8
scripted `devcheck flick`s on an open card tall enough to reach the cap (7 linked activities),
recorded with `devcheck video`, holds counted per fall: 7 of 8 falls hold, on every build tried.

| Hypothesis | Probe | Verdict |
| --- | --- | --- |
| The UI thread is blocked by the React render after `open` flips (`useSheetOpen`) | UI-thread frame callback logging every frame | ruled out: callbacks run every 16.6 ms through the holds; `open` flips at +170 ms, after them |
| The commit that hides the map overlays (`setHideOverlays`) | that commit removed | ruled out: still 7/8 |
| Reanimated pausing its updates while React commits | `DISABLE_COMMIT_PAUSING_MECHANISM` on | ruled out: still 7/8 |
| The owner's guess: the card lays its content out again as its height animates | card height fixed | ruled out: still 7/8 |
| Frames miss their display deadline | `dumpsys gfxinfo` | **open, best lead**: about 2 slow-UI / deadline-missed frames per fall; each frame costs 17–26 ms (UI 10–13 ms plus GPU 5–13 ms) against 16.7 |

Also unexplained: in one hold frame, the card's height and the details' opacity show the new frame
while its top (gorhom's body `translateY`) and the map controls show the previous one.

Next probe: a Perfetto trace across a hold, to see what a late frame spends its time on (the card's
shadow, compositing, the transform applied late). Evidence: `.scratch/device-checks/2026-12-18/`
(`12-tall-batch.mp4`, `13-probe-nohide.mp4`, `14-probe-nopause.mp4`, `15-probe-fixedh.mp4`).

The owner's guess on T-191's side ("the card tries to fit all of its content before contracting")
is answered there: the jump is the release animation's start, not the content.
