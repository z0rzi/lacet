---
category: bug
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-12-20
from: card-editing
blocked_by: []
---
# T-211: the app crashes as the map goes from a trail to an activity: removeViewAt, the parent is not a ViewGroup

Seen three times on the owner's OnePlus DN2103, Android 13, in `dumpsys dropbox --print data_app_crash`: on
2026-12-18 at 13:24:51 and 2026-12-19 at 14:55:03, on builds from before `card-editing`, and on 2026-12-20 at
16:33:07 during that work's device check, on the release build of `b8cb96fc`. Reanimated was 4.5.1 each time;
it is 4.5.5 since `106d7340`, on which the crash has not been looked for.

```
java.lang.IllegalStateException: Unable to remove a view from a view that is not a ViewGroup. ParentTag: 626 - Tag: 622 - Index: 3
  at com.facebook.react.fabric.mounting.SurfaceMountingManager.removeViewAt(SurfaceMountingManager.kt:444)
  at com.facebook.react.fabric.mounting.mountitems.IntBufferBatchMountItem.execute(IntBufferBatchMountItem.kt:125)
  at com.facebook.react.fabric.mounting.MountItemDispatcher.executeOrEnqueue(MountItemDispatcher.kt:379)
```

It is the same place each time: the parent's tag is the view's plus 4, at index 3 (4298 and 4294, 1244 and 1240,
626 and 622). Which view it is has not been looked for.

**What was on screen**, the third time only: the app had started 20 s before, a trail had been shown, its card
opened then collapsed, and an activity was selected by a check hook. The app died about 3 s later, the card
collapsed, nothing touched. What came before the other two is not known.

**To reproduce:** not known. Four repeats of the same switch at once, and some twenty more that day, did not crash.

T-190 is another crash of the same kind, `addViewAt`, as the map turns to an activity. No link has been shown.
