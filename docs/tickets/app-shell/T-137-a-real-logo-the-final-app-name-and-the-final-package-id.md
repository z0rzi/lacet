---
category: enhancement
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-11-28
blocked_by: []
---
# T-137: a real logo, the final app name and the final package id before the first publication

Found on 2026-11-28, reading the repo for what separates it from a first publication.

`app.config.ts` still carries the scaffold's identity: `name` and `slug` `on-foot-rn`, package
`com.zorzi.onfootrn`, scheme `onfootrn`, version `1.0.0`, and a splash on Expo's default blue
`#208AEF`. Whether the icon, adaptive icon and splash images in `assets/images/` are the template's
was not looked at. The user copy already says "On Foot" (the permission string in `app.config.ts`,
`src/recording/options.ts`, `notificationAccess.ts`, `streamHealth.ts`, `src/log/logExportText.ts`).

Wanted, before anything is published: a logo (icon, adaptive icon with its monochrome layer,
splash), the display name the launcher shows, and the final package id. The package id cannot
change once the app is on the Play Store.

What a change of package id or scheme touches, read by the scan, not checked further:

- A new package id is a new app on the phone: the owner's database, preferences and offline packs
  do not follow, and ADR 0004 rejected a second app beside the first.
- The id is written in the device-check toolkit: `tools/device-check/phoneState.ts:1`
  (`APP_PACKAGE`), the `com.zorzi.onfootrn.CHECK_HOOK` broadcast action, the snapshot paths under
  `Android/data/com.zorzi.onfootrn/`, the fixtures.
- The scheme is used by the toolkit's `onfootrn:///trails` link and by the native-intent spec.
- The splash is held until the launch camera is decided
  (`docs/specs-archives/2026-11-02-last-camera-design.md`); new assets leave that hold alone.

T-131 (an activity has a type) repositions the app from hiking to walking, running and cycling,
and has the rewording of "A hiking companion" among its open decisions: the name and the logo
follow from that answer.

**Note, 2026-12-01** (owner, brainstorm of T-131). A name the owner is considering: "Explore" or
"Xplore", the app worded as an exploration companion, since "On Foot" sits oddly once an activity
can be a ride. Not decided: it wants a brainstorm of its own.
