---
category: bug
size:
triage: needs-investigation
priority:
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
