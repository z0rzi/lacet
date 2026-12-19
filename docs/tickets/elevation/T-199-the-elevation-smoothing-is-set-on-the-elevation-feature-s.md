---
category: enhancement
size: S
triage: needs-human
priority: next
origin: owner
filed: 2026-12-19
from: T-132
blocked_by: []
---
# T-199: the elevation smoothing is set on the Elevation feature's page, not on the Settings home

Owner, 2026-12-19. The Settings home was meant to hold one row for the features (T-132's grilling:
"Settings home gets one row, Features"; a feature's own settings live on its page, reached from the
Features page). The elevation smoothing is the Elevation feature's setting, yet it is still a choice
at the bottom of the Settings home, from before features existed.

Related: T-173 (needs-grilling) questions what the 150 m smoothing does to GPS outliers; it may change
the presets, not where they are chosen.

## Brief

**Summary:** the elevation smoothing choice moves from the Settings home to a page of the Elevation
feature, opened from its row on the Features page.

**Current behaviour:** the Settings home ends with an "Elevation smoothing" choice (Off and the
presets in metres). The Elevation feature has a section and no page, so its row on the Features page
opens nothing.

**Desired behaviour:**

- The Elevation feature has a page, declared in its folder's components file as People's is, shown by
  the generic feature page route and titled "Elevation". It holds the smoothing choice: the same
  options, labels, accessibility labels and stored value as today, with a line saying what it smooths
  (the elevation graph and the route's slope colours).
- The Features page's Elevation row opens it, whether the feature is on or off.
- The Settings home no longer holds the choice: its rows only.
- The stored preference is unchanged: no migration, the walker's current choice is kept.

**Key interfaces:**
- The Elevation folder's components file: gains `page`
- `SettingsChoice` and `ELEVATION_SMOOTHING_PRESETS`: reused as they are
- The preferences store's smoothing value and setter: unchanged

**Acceptance criteria:**
- [ ] The Elevation feature resolves to a page titled "Elevation" through the feature page resolver
- [ ] The Elevation row on the Features page opens it, with the feature on and with it off
- [ ] The page offers the same smoothing options as before, and a choice made there is the one the graph and the map read
- [ ] The Settings home has no smoothing choice
- [ ] `npm run verify` is green
- [ ] Device: a smoothing chosen before the update is the one selected on the Elevation page after it, and a new choice changes the graph

**Out of scope:**
- The presets themselves and what smoothing does to outliers: T-173

## Waiting on

Approval of the build: cae82ab4..cae82ab4 on master
