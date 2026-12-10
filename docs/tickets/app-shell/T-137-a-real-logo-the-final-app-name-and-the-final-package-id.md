---
category: enhancement
size: M
triage: needs-grilling
priority: next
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

**Note, 2026-12-02** (owner, logo exploration). The logo is chosen: **canvas-11b, "Patchwork
footpath, along the hedges"**, from a 441-logo exploration kept outside this repo in the sibling
folder `../on-foot-logos` (its own local git repo; `index.html` there is the gallery). A circle of
farmland fields (seeded Voronoi cells, hedges in dark green, a few dotted woods) crossed by a
magenta dashed right-of-way that follows the hedges from the south-west rim to the north-east rim,
as a shortest path along the field edges. Source `teams/canvas/src/canvas-11b.html` (HTML + Canvas,
deterministic), render `teams/canvas/png/canvas-11b.png` (1024 px). It carries no lettering, so it
holds whichever name is chosen. Still to derive from it: the icon, the adaptive icon with its
monochrome layer, and the splash. The exploration flagged it as busy at small size, so the 48 px
launcher icon needs checking, and simplifying if it does not read.

**Triage, 2026-12-07.** Confirmed: `app.config.ts` holds the scaffold identity as described, and
the images in `assets/images/` are the template's (unchanged since the scaffold commit of
2026-08-19). T-131 is done: the activity-sport spec left the app's name and tagline here. No other
Ticket asks for the identity. A new package id and T-136's new signing key each force a fresh
install of the owner's app; both are best done at the same moment.

**Triage, 2026-12-10.** T-154 found `lacet.app` taken and chose `lacetapp.com`, which weakens the `app.lacet` package id; `com.lacetapp` is an option too.

## Open decisions

Settled, 2026-12-07 (owner):

- The name is **Lacet**: the launcher's display name and the user copy that says "On Foot" today.
- The logo is canvas-11b (see the note of 2026-12-02); the Ticket stays whole, logo and identity
  together.
- The owner's data follows the id change through a one-time adb copy of the database and the
  preferences from the old app to the new one; offline packs are downloaded again.

Still open:

- The package id, permanent and shown in the store URL: `app.lacet` (brand, wants `lacet.app`),
  `fr.lacet` (wants `lacet.fr`) or `com.zorzi.lacet` (personal, no domain): *fine for grilling*
- The link scheme, `lacet` proposed and not contested: *fine for grilling*
- The splash background colour, and whether the 48 px icon needs a simplified canvas-11b: *fine for grilling*
