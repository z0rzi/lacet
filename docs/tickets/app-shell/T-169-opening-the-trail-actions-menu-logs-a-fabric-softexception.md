---
category: bug
size: S
triage: rejected
priority: later
origin: agent
filed: 2026-12-08
from: feature-list
blocked_by: []
---
# T-169: opening the trail actions menu logs a Fabric SoftException: View [-1] has no SurfaceId

Seen in feature-list's final check, 2026-12-08 22:17:50, release build of `8ff43fb` (holding the
react-native-screens patch of `e76a645`), on opening a trail's actions menu from the Trails list:

```
E/unknown:UIManagerHelper: Unhandled SoftException java.lang.IllegalStateException: Fabric View [-1] does not have SurfaceId associated with it
```

The trace runs through `ReactModalHostManager` (`onShow`) and react-native-keyboard-controller's
`FocusedInputObserver` / `KeyboardAnimationCallback`, not through react-native-screens. Not fatal;
`devcheck native-errors` does not report it (tag outside its filter). Unknown whether builds before
`e76a645` log it too: the first step is to look for it on an older build.

Reproduce: Trails tab, a row's "Trail actions"; `adb logcat -s unknown:UIManagerHelper`.
Evidence: `.scratch/device-checks/2026-12-08/44-app-log.txt` (gitignored, local).

## Rejected

Declined (owner, 2026-12-10): a non-fatal log line from a library with no symptom; a real fault gets its own Ticket with the symptom.
