---
category: enhancement
size: S
triage: ready-to-implement
priority: later
origin: owner
filed: 2026-11-15
from: "[[2026-11-15-device-check-speed-rerun]]"
blocked_by: []
---
# T-109: a device check cannot tell which build is on the phone, and still sends raw key presses

**Severity** (before the migration): should-fix.

Two gaps of the device-check toolkit, both seen in the measurement of
[[2026-11-14-device-check-speed-design]]: they cost the most wall time, and they are what the
Sonnet trial broke, so the model was not adopted.

**Build identity.** `build-has` (`tools/device-check/buildHas.ts`) answers only whether the
installed JS bundle holds a string the change introduced. A change with no new string, T-49's
hydration fix for one, cannot be proved on the phone. The Opus re-run of 2026-11-14 built and
installed a release for that reason alone (about 20 min of its 58.5). The Sonnet trial of
2026-11-15 skipped the build and claimed T-49 "by install date", which names no commit; its
verdict held only because the installed APK happened to be the re-run's `c7f942b`. If the bundle
carried the commit it was built from, the preflight could say "installed = X, contains Y" for any
change on master, and a build would be needed only when the installed commit lacks it. The app
logs `launch cold start {"appVersion":"1.0.0"}` (`src/log/deviceInfo.ts`), which says nothing of
the build.

**Leaving the app.** The toolkit has `back`, `type` and `scroll` behind its foreground guard, but
no way home. The Sonnet trial left On Foot with the raw Home key three times, outside the guard
that keeps a check's key presses away from the owner's other apps; the skill allows raw `input`
only for the app switcher and waking the screen. The Opus re-run went through the app switcher.

Feature-sized: goes brainstorm → spec → plan, this ticket then points at the spec. The build
identity half is folded into [[2026-11-15-check-hooks-design]]: `state` names the commit and the
native fingerprint of the installed build. The leaving-the-app half stays here. After it lands,
the same check is run once more by a cold Opus and a cold Sonnet, with the waits the claims require
counted the same way, for the speed-up figure the first measurement could not give and the model
decision of the speed spec's item 07.

## Triage (2026-11-24)

The build-identity half is done: check-hooks (`5b4c865`) gave `state` the installed build's commit,
uncommitted changes and native fingerprint, and `build-has --commit` reads it. The toolkit still has
no command that leaves On Foot. The owner kept this Ticket to that alone; the cold Opus and Sonnet
re-run is dropped from it.

## Brief

**Summary:** The device-check toolkit has a guarded way home, so a check never sends a raw Home key.

**Current behaviour:** `back`, `type` and `scroll` run behind the foreground guard, but nothing leaves On Foot; the skill allows raw `input` only for the app switcher and waking the screen, and an agent left the app with the raw Home key three times in the 2026-11-15 trial.

**Desired behaviour:** a `devcheck home` command that refuses, like the other screen commands, when another app is in front; otherwise sends Home and waits for On Foot to leave the foreground, then reports what is in front. It is a `do` step like `back`. The device-check skill lists it, and its rule on raw input stays as it is.

**Key interfaces:**
- `commandLine.ts` / `cli.ts` (`tools/device-check/`): the new command and its `do` step
- `.claude/skills/device-check/SKILL.md`: the command table and the `do` list

**Acceptance criteria:**
- [ ] Test-first: `home` with another app in front is refused without sending a key
- [ ] `home` with On Foot in front sends Home, then reports the app now in front
- [ ] `do` accepts `home` as a step
- [ ] The skill's command table and `do` list name it
- [ ] `npm run verify` green
- [ ] **User:** on the phone, `devcheck home` from the map lands on the launcher

**Out of scope:**
- The cold Opus and Sonnet re-run of the speed measurement
