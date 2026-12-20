---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-16
from: T-137
blocked_by: []
---
# T-195: the app's own colours come from the Lacet logo

Owner, grilling of T-137, 2026-12-16. The app becomes Lacet, with an orange shoelace as its logo.
The owner wants the app's own controls (buttons, switches) to take a logo colour instead of today's
blue. T-137 makes that first recolour, with the icon and the splash; this Ticket polishes the app's
colours after it, and starts with a brainstorm.

The logo's colours: orange `#E2572A` (the lace), dark green `#2E3A2F` (the lace tips), cream
`#F7EEDB` (the background).

Read in the code that day, before T-137's recolour:

- The colours are roles in `src/theme/colors.ts`, one palette for light and one for dark. The accent
  is `controlAccent`, `#2196F3` in light and `#42A5F5` in dark, with `onControlAccent`,
  `controlAccentProgress` and the switch roles beside it. About 20 files read these roles.
- **Orange is taken on the map.** `recordingLine` is `#FF5722` (light) and `#FF7043` (dark), close to
  the logo's orange, and `slopeUphill` is `#F57C00`. An orange accent could read as "recording". The
  logo's dark green does not have that clash, but `slopeDownhill`, `success` and `intensityLow` are
  greens.
- `userPuck` is the same blue as the light accent, under its own role, so it can stay blue.
- The accent is also used for the sport's name (`src/sport/sport.ts`), the rain icon
  (`src/features/weather/weather.ts`) and the recording notification (`src/recording/options.ts`).
- The activity-sport spec (`docs/specs-archives/2026-12-02-activity-sport.md`, story 24) keeps one
  accent colour whatever the sport, "so that colour keeps meaning effort and difficulty".

**Triage, 2026-12-20.** T-137's recolour landed (`d6f76ed9`, lacet-identity): the controls are green, from the logo's lace tips. Its first open decision below can now be judged on the phone.

## Open decisions

- Settled (owner, 2026-12-16): the app's controls take a logo colour, done in T-137; this Ticket polishes it.
- Whether T-137's accent holds up in use, in light and in dark mode, and what to adjust: *worth more brainstorming*
- How far it goes: the controls only, or also the backgrounds and surfaces (cream, dark green): *worth more brainstorming*
- Whether the map's colours (recording line, trail, activity, slopes) move to stay apart from the new accent: *worth more brainstorming*
- Whether rain, the sport's name and the recording notification follow the accent or get their own colour: *fine for grilling*
- The contrast of text and icons on the accent, in both modes: *fine for grilling*
