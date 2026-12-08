---
category: enhancement
size: M
triage: ready-to-implement
priority: later
origin: owner
filed: 2026-12-08
from: T-132
blocked_by: [T-162]
---
# T-165: the recording notification shows the pill's figures

Piece 10 of 10 of the features work, cut from T-132 at its grilling (owner, 2026-12-07 and 2026-12-08). It takes T-85's content.

Terms are the glossary's: **Feature**, **Field**, **Section**, **Head**, **Figure**, **Companion**,
**Card** (detail card), **Pill**, **Sport**. ADR 0005 holds: a sport is settings, never a branch.

Found at the grilling (2026-12-07): expo-location 57.0.11 has no call that updates the foreground
service's notification. Calling `startLocationUpdatesAsync` again on the registered task removes
the location request and issues a new one (`LocationTaskConsumer.setOptions`), which loses tracking
when no provider answers, and it throws when the app is in the background. No notification library
is installed. The repo already patches expo-location (`patches/`).

## Brief

**Summary:** the recording notification shows the pill's figures, updated as the recording goes, through one native call added to expo-location by patch.

**Current behaviour:** the notification's text is the constant of `RECORDING_OPTIONS.notification`, "Recording your activity", handed once to the location port.

**Desired behaviour:**

- While recording, the notification's body is the figures the pill shows for the session's sport,
  in its order, as one line ("1:12:40 · 6.4 km · 11:20 /km · 320 m"). Paused, it says so before the
  frozen figures.
- It is updated from the background task as fixes arrive, at most once every 10 s, in the
  foreground and in the background, with no restart of the location request.
- The patch adds one call to expo-location that rebuilds the notification under the id the
  foreground service already holds. The location port exposes it as a method; recording code never
  sees the SDK (the location seam).
- If the call fails or the patch is absent, the notification keeps its last text, one `warn` line is
  logged per recording, and the recording goes on.
- The text is a pure function of the figures' formatted values.

**Key interfaces:**
- The location port: one method to set the tracking notification's text
- `RECORDING_OPTIONS.notification`: the text before the first update
- `patches/expo-location+*.patch`: one native method more; `/deps-check` covers it at every Expo upgrade

**Acceptance criteria:**
- [ ] The text function gives one line from the session's chosen figures, and the paused form
- [ ] Updates are sent at most once per 10 s whatever the rate of fixes
- [ ] A failing port call does not reject, logs once per recording, and the controller keeps recording
- [ ] No file outside the location directory imports expo-location (the seams test is green)
- [ ] Device: with the app in the background, the notification's distance grows during a faked walk, and no fix is lost against a recording made without the update
- [ ] Device: pausing shows the paused form

**Out of scope:**
- Buttons in the notification (pause, stop)
- A second list of figures for the notification
