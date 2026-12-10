---
category: enhancement
size: L
triage: needs-grilling
priority: next
origin: owner
filed: 2026-11-15
from: "owner, test-phone discussion, 2026-11-15"
blocked_by: []
---
# T-111: a recording is checked against one manufacturer's battery manager only

**Severity** (before the migration): investigate.

The app is meant to record a hike on any Android phone. Manufacturers add their own background
killers on top of stock Android's Doze and app standby: Samsung's sleeping and deep-sleeping apps,
Xiaomi's autostart and battery saver, Huawei's app launch manager, Oppo/OnePlus battery
optimisation (dontkillmyapp.com ranks them). They can stop a foreground service, refuse to restart
a killed process, or hold location deliveries, all of which stock Android allows.

Every recording so far was checked on one phone, the owner's OnePlus DN2103 (Android 13,
OxygenOS). The only manufacturer-specific handling in the app is the `setPersisted(false)` patch on
`expo-task-manager`, for a crash on ColorOS/OxygenOS
(`docs/design/specs/2026-08-22-onfoot-rn-record-activity-design.md`, "Patch `expo-task-manager`").
Nothing in `src/` or `app.json` asks for a battery-optimisation exemption or tells the walker about
the manufacturer's setting.

The process-death design ([[2026-11-14-recording-survives-process-death-design]]) depends on the
system restarting a killed process: "the fused provider's pending intent outliving the process".
Whether a manufacturer that blocks background starts lets that restart happen was not checked on
any phone.

The debug log cannot tell manufacturers apart yet. Its header has `model` and `androidVersion`
(`src/log/deviceInfo.ts`), not `Platform.constants.Manufacturer`. A kill shows up only as the gap
the relaunch reports ("No position between …", `src/recording/interruption.ts`).

A device check cannot show any of this while the phone is on a cable. Charging lifts Doze, and
most manufacturer killers ignore a charging app. Measuring needs an unplugged phone, the screen
off, for an hour or more.

Feature-sized: it goes brainstorm → spec → plan, now that T-95 has landed (2026-11-15).

**Triage, 2026-12-10.** The record-activity spec is now in `docs/specs-archives/`. T-138 (first launch) names this Ticket for where the battery ask is shown; T-139 shares the device-info header, which still has no manufacturer.

## Open decisions

- Settled: the app is meant to record on any Android phone; T-95 (a killed process keeps its track) has landed on the owner's OnePlus.
- Which manufacturers, in what order (by market share: Samsung, then Xiaomi), and on which phones, since the owner has one: *worth more brainstorming*
- How each is measured: a field walk, or an unplugged phone at home under a mock walk, screen off for an hour or more: *worth more brainstorming*
- The response: ask for the battery-optimisation exemption (Play's policy on `REQUEST_IGNORE_BATTERY_OPTIMIZATIONS` first), a per-manufacturer hint pointing at the right setting, or both, and where the walker sees it: *worth more brainstorming*
- The manufacturer (`Platform.constants.Manufacturer`) in the debug log's header, so a field gap reads per brand: *fine for grilling*
