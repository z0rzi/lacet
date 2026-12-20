---
category: bug
size:
triage: needs-investigation
priority: next
origin: agent
filed: 2026-12-16
from: card-sections
blocked_by: []
---
# T-190: the app crashes as the map shows an activity just saved: addViewAt, the child already has a parent

Seen once, on 2026-12-16 at 21:18:52, during the device check of `card-sections`, on the release build
installed **before** that work (`532e270`), OnePlus DN2103, Android 13. A run recorded along a trail was
saved with **Save** on the save form. The activity was stored, then the app died about 0.1 s later, as
the Map switched to it. After the relaunch the activity was there, whole.

```
java.lang.IllegalStateException: addViewAt: failed to insert view [4868] into parent [4894] at index 29
  at com.facebook.react.fabric.mounting.SurfaceMountingManager.addViewAt(SurfaceMountingManager.kt:384)
  at com.facebook.react.fabric.mounting.mountitems.IntBufferBatchMountItem.execute(IntBufferBatchMountItem.kt:122)
  at com.facebook.react.fabric.mounting.MountItemDispatcher.executeOrEnqueue(MountItemDispatcher.kt:379)
  …
Caused by: java.lang.IllegalStateException: The specified child already has a parent. You must call removeView() on the child's parent first.
  at android.view.ViewGroup.addViewInner(ViewGroup.java:5341)
  at com.facebook.react.views.view.ReactClippingViewManager.addView(ReactClippingViewManager.kt:36)
  at com.facebook.react.fabric.mounting.SurfaceMountingManager.addViewAt(SurfaceMountingManager.kt:381)
```

It is native, so the debug log holds nothing of it. The parent has some thirty children; which view it is
has not been looked for.

Seen again on 2026-12-20, during the device check of `company-pace`, release build of `e441f861`: the same
exception, again at index 29 (`view [718] into parent [750]`), about 0.2 s after `recording finished`. The
activity was stored whole. This time the recording followed no trail, its form held a companion, and the
process had been relaunched after a kill. It was the one save made through the form in that check; the five
made by the hook did not crash. Each of the two checks that saw the crash made one form save, the one that
crashed.

**To reproduce:** record along a trail, pause, **Stop and save recording**, fill the form, **Save**. It
happened on the one save made through the form in that check; the saves made by the `record save` hook did
not crash. Not tried again, and not tried on a build holding `card-sections`.

## Triage (2026-12-20)

Not retried. The crash was seen once, on a build from before `card-sections`, and the build on the phone today
answers no check hook, so the app could not be driven. Nothing in the code read today names the view. No other
Ticket reports it; the evidence of the day is `.scratch/device-checks/2026-12-16/25-crash-old-build.txt`, not
kept in the repo.

**Where the next dig starts**, on a build with check hooks that holds `card-sections`:

- A route of about 300 m, imported for a sport and selected. Then, ten times or until it crashes: `record
  start`, a short walk, `record pause`, **Stop and save recording**, and the save form's own **Save**. The
  `record save` hook never crashed, so the form is the path to try. Vary what the form holds: nothing touched;
  effort, rating and weather set; a companion and a tag added.
- After each save, compare the process's pid and read `dumpsys activity exit-info`. On a crash, keep the stack
  from `dumpsys dropbox --print data_app_crash`, the debug log around the save, and what the form held; then
  the same form three times more, for how often it comes.
- The parent has some thirty children and takes one at index 29 that still has a parent, through
  `ReactClippingViewManager`: look for it among the views the Map mounts as it goes from the recording to the
  saved activity (`MapScreen`, `MapInfoSheet`, the card's sections).
- Ten saves with no crash on a current build: say so here, and the owner decides whether it stays open.
