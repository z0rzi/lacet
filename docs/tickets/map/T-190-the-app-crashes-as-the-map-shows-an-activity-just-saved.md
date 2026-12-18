---
category: bug
size:
triage: needs-triage
priority:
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

**To reproduce:** record along a trail, pause, **Stop and save recording**, fill the form, **Save**. It
happened on the one save made through the form in that check; the saves made by the `record save` hook did
not crash. Not tried again, and not tried on a build holding `card-sections`.
