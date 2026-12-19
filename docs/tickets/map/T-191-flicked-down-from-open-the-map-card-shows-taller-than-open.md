---
category: bug
size: S
triage: needs-grilling
priority: now
origin: owner
filed: 2026-12-18
blocked_by: []
---
# T-191: flicked down from open, the map card shows taller than open for a frame as the finger lifts

Owner, 2026-12-18: "when the bottom card is open, and I flick it down, it looks like when my finger
leaves the screen, for one or 2 frames, the card gets way bigger before contracting (sometimes
taking all the screen)". About one flick in five.

**Seen on a recording.** scrcpy from the PC, 60 fps (`nix-shell -p scrcpy`, then
`scrcpy --no-playback --no-audio --max-fps=60 --record=<file>`; the phone's own `screenrecord` is
SELinux-blocked for the shell user). In 30 s of the owner's flicks on an activity's detail card, 3 of
about 16 flicks showed it, each the same way, card top in screen pixels of 2400:

| frame | open, held | dragged | release frame | next | then |
| --- | --- | --- | --- | --- | --- |
| 39 | 480 | 616 | **400** | 1024 | collapsed |
| 1014 | 480 | 592 | **368** | 1008 | collapsed |
| 1263 | 480 | 576 | **288** | 920 | collapsed |

On the release frame the card's top is above the open snap point and more of the details show than
the open card ever shows (a second "Completed" entry), the nav row still at the card's bottom. One
frame later the card is well on its way down. Expected: the card goes from where the finger left it
straight down to collapsed.

**What the code shows, not yet tied to the frames.** The card's drawn height is
`containerHeight − animatedPosition` (`src/map/CardFrame.tsx`, `sheetHeightAbove`), so the frame
means gorhom's position went above the open detent, or the container height changed, for one frame.
On release, gorhom's `handleOnEnd` (`useGestureEventsHandlersDefault`, patched in
`patches/@gorhom+bottom-sheet+5.2.14.patch`) stops the running animation and animates to the
destination with `velocityY / 2`; at the same time `SheetMotion` (`src/map/SheetMotion.tsx`) hands
gorhom the measured snap points in place of the ones held under the finger. Ruled out as such:
gorhom's snap point reaction returns early when the new snap points equal the old, so the swap
moves nothing unless the measured open height changed during the drag.

**Reproducing without the owner:** `adb shell input swipe` from the open card's details downward,
short duration, while scrcpy records; card top per frame read from the frames (the card is the
white area under the search pill).

T-192 is the other release-time symptom of the same recording, the card stopping for a few frames
mid-collapse; they may share a cause.

## Investigation (2026-12-18)

**Cause found.** Diagnosed by an agent with `[DEBUG-flick]` logs on gorhom's `animatedPosition`, the
release animation's `startTime` and each frame's timestamp, over two captures of the owner's
flicks (video plus `getevent` trace). The instrumented build is gone; the phone runs a clean one.
The sheet's own position steps back on release in 24 of 31 of the owner's releases, e.g. `196.1 |
209.5 → 161.0 → 356.3` dp, one of them to 51.6 dp with the open detent at 160. On a card tall enough
to reach the open cap (7 linked activities), 13 of the owner's 29 falls dipped, 6 above open.

- On Android, gorhom animates every move with `withTiming`, 250 ms, `Easing.out(Easing.exp)`
  (`node_modules/@gorhom/bottom-sheet/src/constants.ts:68-75`).
- `handleOnEnd` calls `animateToPosition` from the gesture's end event, outside any frame callback,
  so Reanimated takes the start time as `global.__frameTimestamp || global._getAnimationTimestamp()`,
  the current time (`node_modules/react-native-reanimated/src/valueSetter.ts:48-50`).
- The next frame steps the animation with that frame's vsync timestamp, which can be **earlier**
  than the start time. `timing()` does not clamp the negative runtime
  (`node_modules/react-native-reanimated/src/animation/timing.ts:104-114`), and
  `Easing.out(Easing.exp)` of a negative time is `1 − 2^(−10t)`, below zero and growing
  exponentially: the card moves away from its destination, up. One release, measured: start at
  …793.0 ms, next frame at …790.6, so t = −2.4/250 and progress −0.069; the logged position matches.
  About 9 ms early throws the card up by about 140 dp.
- A finger lifts just after a vsync, so it hits the window. `input swipe` lifts 9–13 ms after one, so
  scripted flicks (3 step-backs in 31) rarely do. That is why `devcheck flick` doesn't reproduce it.
- A smaller version of the same effect makes the first frame after release repeat the last drag
  position, which looks like a one-frame hold.

Ruled out: the patched `handleOnEnd` (`patches/@gorhom+bottom-sheet+5.2.14.patch`) and the snap-point
swap in `SheetMotion`. Evidence: `.scratch/device-checks/2026-12-18/` (videos), and the owner captures
and logs in the session scratchpad (`owner3.mp4`, `owner3.touch`, `owner3.log`, `probe-*.log`), not
kept.

Every gorhom animation started outside a frame callback is exposed the same way, not only the
release: a tap on the pip, a snap point change.

## Open decisions

- Settled (owner, 2026-12-19): the fix lands in Reanimated, as a patch of how a `withTiming` animation meets a frame earlier than its start, so every `withTiming` in the app and every gorhom sheet takes it in the same change.
- Settled (owner, 2026-12-19): the expected behaviour is the card going on down from where the finger left it, with no frame skipped; turning the jump into a one-frame hold (runtime clamped at zero) falls short of it.
- How the patch starts an animation begun between frames: from the frame's own timestamp (the release frame shows the card where the finger left it, then falls), from the last frame's timestamp bounded by one frame interval (the release frame already shows one frame of fall), or from the touch-up's own event time carried from gesture-handler through gorhom (exact, the largest change): *worth more brainstorming*
- Whether gorhom's Android animation, a timing that ignores the release velocity, should match the flick's speed at release (a spring given the velocity, as on iOS), so the fall starts at the finger's speed: *fine for grilling*
- Whether to report it upstream, after checking whether a Reanimated newer than 4.5.1 already handles it: *fine for grilling*
