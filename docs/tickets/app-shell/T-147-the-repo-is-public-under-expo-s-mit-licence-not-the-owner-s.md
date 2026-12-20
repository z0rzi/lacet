---
category: docs
size: S
triage: needs-grilling
priority: now
origin: owner
filed: 2026-12-07
blocked_by: []
---
# T-147: the repo is public under Expo's MIT licence, not the owner's GPL-3.0

From the brainstorm on publication and revenue, 2026-12-07. The app is to be published free and
open source; open code is what makes "nothing leaves your phone" checkable.

Found that day: `z0rzi/on-foot` is **public** on GitHub, and its `LICENSE` is the Expo template's,
"The MIT License (MIT) / Copyright (c) 2015-present 650 Industries, Inc. (aka Expo)". `package.json`
has no `license` field. The code is labelled as Expo's, under MIT.

Wanted: the owner's own licence and copyright on the repo. GPL-3.0 was proposed: a direct copy of the
code must stay open (OsmAnd's model, GPL-3.0 with a paid Play build and a free F-Droid one). The
brainstorm also noted that no licence stops an AI-assisted clean-room rewrite; the defence against a
look-alike clone is the name (a trademark on "Lacet", later), not the licence.

Checked the same day: the full git history (742 commits) holds no secret (no Mapbox token, `.env`,
keystore or email address); the device-check fixtures were anonymised in every version.

**Triage, 2026-12-20.** Still true: `LICENSE` is Expo's MIT text and `package.json` has no `license` field. The repo is now `z0rzi/lacet`, still public.

## Open decisions

Settled, 2026-12-07 (owner): open source, priority `now` since the repo is already public.

- GPL-3.0 or another licence, and the copyright line (name, year): *fine for grilling*
- Whether `package.json` gets a `license` field, and whether third-party notices (Expo, the map SDK) need a file: *fine for grilling*
