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
# T-210: the app crashes once at its first start after an install, in Android's own splash screen hand-over

Seen once, on 2026-12-20 at 18:47:42, at the first start after `devcheck build` installed the release build of
`fbb8f152`, OnePlus DN2103, Android 13. The app came back by itself and has started many times since without it.

```
java.lang.NullPointerException: Attempt to invoke direct method 'void android.view.SurfaceControl.checkNotReleased()' on a null object reference
  at android.view.SurfaceControl$Transaction.hide(SurfaceControl.java:3077)
  at android.app.ActivityThread.syncTransferSplashscreenViewTransaction(ActivityThread.java:4352)
  at android.app.ActivityThread$1.onDraw(ActivityThread.java:4329)
  at android.view.ViewTreeObserver.dispatchOnDraw(ViewTreeObserver.java:1132)
```

The stack holds Android's code alone: it is where the system hands the splash screen over to the app, which a
splash exit listener asks for. The app has its own splash module, `modules/splash`, behind `src/splash/`: whether
it asks for that hand-over, and what it does with the view, has not been read. That start was slow, 15 s between
the JS runtime starting and the map.

**To reproduce:** not known. It was the one crash in the several installs of that day.

The records of crashes on the phone (`dumpsys dropbox --print data_app_crash`) go back to 2026-12-18 and hold no
other like it.
