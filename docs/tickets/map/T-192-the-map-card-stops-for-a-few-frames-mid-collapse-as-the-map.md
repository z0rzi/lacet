---
category: bug
size: S
triage: ready-to-implement
priority: next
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
| The commit that hides the map overlays (`setHideOverlays`) | that commit removed | **the cause**, misread at first: see Cause below |
| Reanimated pausing its updates while React commits | `DISABLE_COMMIT_PAUSING_MECHANISM` on | ruled out: still 7/8 |
| The owner's guess: the card lays its content out again as its height animates | card height fixed | ruled out: still 7/8 |
| Frames miss their display deadline | `dumpsys gfxinfo` | ruled out by the trace below: a buffer every vsync through the holds |

Also unexplained: in one hold frame, the card's height and the details' opacity show the new frame
while its top (gorhom's body `translateY`) and the map controls show the previous one.

Evidence: `.scratch/device-checks/2026-12-18/`
(`12-tall-batch.mp4`, `13-probe-nohide.mp4`, `14-probe-nopause.mp4`, `15-probe-fixedh.mp4`).

The owner's guess on T-191's side ("the card tries to fit all of its content before contracting")
is answered there: the jump is the release animation's start, not the content.

## Cause (2026-12-18)

Found by a second agent with an atrace recorded beside a `devcheck video`. Every fall holds twice,
for different reasons, and counting "falls with any hold" hid the second:

- **Early hold**, on the release frame near the top of the path: the small form of T-191's cause
  (the release animation started after the frame that steps it). Left to T-191. Its spring may leave a
  hold of one frame there, which the owner did not feel and accepts (2026-12-19).
- **Late hold**, mid-fall near 1580 px of 2400, the frame the map controls come back in: this
  Ticket. Counted apart, the "commit removed" probe above already showed it, 1 late hold in 8 falls
  against 4/4 and 6/8 on the runs beside it.

**A React commit made while the card moves costs the card one frame.**

1. As the card drops below half the screen, `MapScreen` flips its `hideOverlays` state through
   `runOnJS(setHideOverlays)` (`src/map/MapScreen.tsx:67-73`), re-rendering the whole screen.
2. Reanimated's commit hook pauses Reanimated's own commits until that React commit is mounted
   (`ReanimatedCommitHook.cpp`, around line 104).
3. Android mounts the React transaction at the start of the frame but reports the mount only after
   it (`FabricUIManager.java`, around line 1486, `postAtFrontOfQueue`). In that frame Reanimated is
   still paused and skips its commit (`ReanimatedModuleProxy.cpp:800-808`), so the frame is drawn
   with the previous frame's animated values. Reanimated unpauses after it
   (`ReanimatedMountHook.cpp:56-58`) and the card jumps on the next frame.

The atrace (`trace2.txt`) with its video (`19-t192-trace.mp4`): a normal fall frame holds a Reanimated
mount about 3 ms into the animation phase (7 prop updates, 13-14 layouts, the card's height). The hold
frame, at +9172 ms, holds one React mount at the phase's start (3 removes, 2 inserts, 1 delete,
3 layouts) and no Reanimated mount. The main thread and RenderThread produced a buffer every vsync
through the holds.

**A fix, shown on the phone.** The hide flag becomes a shared value: `MapScreen` derives it with
`useDerivedValue(() => overlaysHidden(...))`, dropping the state and the `runOnJS`, and
`HideableOverlay` takes `hidden: SharedValue<boolean>`, driving its opacity with an animated style and
its `pointerEvents` and `importantForAccessibility` with animated props. The overlays then hide on the
UI thread, in the card's own frame, with no React render. Patch, unapplied:
`.scratch/device-checks/2026-12-18/t192-fix.patch` (2 files, 70 lines).

Same open activity card, 8 scripted flicks per build, late holds counted:

| Build | Late hold frames | Falls with a late hold |
| --- | --- | --- |
| master | 5 | 5 of 8 |
| the patch | 1 | 1 of 8 |
| master with Reanimated's `DISABLE_COMMIT_PAUSING_MECHANISM: true` | 1 | 1 of 8 |

Early holds are about the same on all three (10, 10, 13 frames). Videos: `18-t192-base.mp4`,
`20-t192-fix.mp4`, `21-t192-nopause.mp4`, all in `.scratch/device-checks/2026-12-18/`.

Not yet checked:

- the one late hold left with the patch;
- a tap where a hidden control sits, now that `pointerEvents` is an animated prop (on the patch's
  build the controls leave the labels while the card is open and return when it collapses);
- `npm run verify` on a branch: the patch's tests ran in a worktree (2006 passing, against 2636 on
  master), where jest can leave tests out.

**Triage, 2026-12-20.** The owner chose the fix in the app's own code (the patch above) over Reanimated's
`DISABLE_COMMIT_PAUSING_MECHANISM` flag, which measured the same but changes every animation of the app.
`MapScreen` and `HideableOverlay` are still as the cause describes them.

## Brief

**Summary:** the map's overlays hide and come back without a React render, so the card keeps moving on every
frame as they do.

**Current behaviour:** as the card crosses half the screen, `MapScreen` flips a React state that hides or shows
the overlays. Reanimated skips a frame while that render is mounted: the card holds, then jumps (5 falls of 8 on
the owner's phone).

**Desired behaviour:**
- Whether the overlays are hidden is a value the UI thread holds and applies, in the card's own frame. The card
  crossing half the screen renders nothing in React.
- Hidden, the overlays are invisible, take no touch and are out of the accessibility tree, and stay laid out, as
  today. Shown, they take touches as today.
- The architecture docs hold the rule this rests on: nothing renders in React while a sheet moves, and why.

**Key interfaces:**
- `HideableOverlay`: `hidden` becomes a shared value
- `MapScreen`: derives it from `overlaysHidden`, with no state and no `runOnJS`

**Acceptance criteria:**
- [ ] The card crossing half the screen, either way, re-renders neither `MapScreen` nor the overlays (tested)
- [ ] Hidden and shown give the overlay the same opacity, `pointerEvents` and `importantForAccessibility` as today (tested)
- [ ] The rule is written in `docs/architecture/`, where a change to a sheet or an overlay is read about
- [ ] `npm run verify` green
- [ ] Device: 8 scripted flicks down on a tall open card, counted on a video, hold mid-fall on at most 1
- [ ] Device: with the card open, a touch where a hidden control sits does not press it; collapsed again, each control works
- [ ] **User:** a flick down from open feels like one movement

**Out of scope:**
- Reanimated's `DISABLE_COMMIT_PAUSING_MECHANISM` flag
- The hold at the release of the flick (T-191, accepted by the owner)
- `useSheetOpen`'s render, at the very end of a fall
