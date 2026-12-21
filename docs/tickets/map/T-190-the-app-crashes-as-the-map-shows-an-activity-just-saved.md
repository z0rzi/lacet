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

## Seen again (2026-12-20, 16:28:21)

On the release build `e4d1a175`, which holds `card-sections`, during the device check of `card-editing` and before
its build was installed. A hike recorded along a trail was saved with the form's own **Save**, with a description
and a companion in it. The debug log has `finished`, then the map going to `trail` and to `activity` within 0.1 s,
then the death at about the same moment. The activity was kept. One form save was made that day, and it crashed.

It is the same place as the first time: index 29, the parent's tag the view's plus 26 (4894 and 4868, then 2618 and
2592). In `company-pace`'s check it was index 29 too, but plus 32. Reanimated was 4.5.1; it is 4.5.5 since `106d7340`. T-211 is another
crash of the same kind, `removeViewAt`.

**Again at 18:54:01**, on the release build of `fbb8f152`, which holds `card-editing` and Reanimated 4.5.5: so the
upgrade does not fix it. The same kind of save, a hike of 480 m along a trail with a description and a companion,
died about 2 s after **Save**; the activity was kept, whole. Same place: index 29, the parent's tag the view's plus
26 (7596 and 7570). A second save alike, of 880 m, did not crash.

In the three checks that saw it, `company-pace`'s among them, four of the five form saves crashed, and no save by the `record save` hook: the
form's own **Save** is the way to make it happen. The form saves of other checks have not been counted.
