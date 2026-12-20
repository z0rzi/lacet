---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: agent
filed: 2026-11-28
blocked_by: []
---
# T-140: the app's strings are translatable, French first

Found on 2026-11-28, reading the repo for what separates it from a first publication.

Every string the user reads is English, written in the components and in the formatters
(`src/format/units.ts`, `src/trails/format.ts`, `src/activities/format.ts`). Nothing reads the
phone's locale. No Ticket mentions a locale, a translation or French.

Wanted: strings held where they can be translated, and a second language, French.

What the scan read, not checked further:

- D88 (`docs/specs-archives/2026-11-06-hiking-ux-design.md`) rules how every duration reads
  ("45 s", "2 min 05 s", "1 h 02"); the presentation-formatters spec rules where formatters live,
  and the `exportRules` gate forbids `src/data/` from exporting a `format*` symbol.
- The debug log stays English: a `message` is a "short, fixed phrase" that Tickets,
  `docs/device-checks.md` and the toolkit read by its text.
- The device-check toolkit finds controls by their English label
  (`tools/device-check/confirmRefusal.ts`, the `ui-*.xml` fixtures, the `DEVCHECK ` prefix). With
  the language following the phone's locale, a check needs a pinned language.
- The Android permission string is in `app.config.ts`, outside any JS string table. So is the
  recording notification's text, a constant in `src/recording/options.ts` handed once to the
  location port.

Neighbours, none ruled: T-19 (units) lands in the same formatter layer, which should leave a unit
system reachable; T-131 rewords strings this would translate; T-132 (T-85 folded into it) replaces the notification text;
T-131 generates a default title (T-30, folded there).

**Triage, 2026-12-07.** Confirmed: no localisation package in `package.json`, nothing reads the
locale; a rough count finds some 60 English literals in the JSX of about 18 files, beside the
formatters, the alerts and the two native texts, a few hundred strings in all. T-131 is done; the
activity-sport spec left the sport names' translation here. No other Ticket asks for a language.

**Triage, 2026-12-10.** T-132's notification text is now T-165. T-131 and T-132 added strings: the sport titles, the recording title, the Features page.

**Note, 2026-12-18** (owner, grilling of T-137). It waits for T-137, which renames the app in the same
texts (the permission string, the recording notification), so that they are translated with "Lacet"
already in them.

**Triage, 2026-12-20.** The wait is over: T-137's rename landed (`d6f76ed9`, lacet-identity), so the permission string and the recording notification now carry "Lacet".

## Open decisions

Settled, 2026-12-07 (owner): wanted before the first publication; French is the second language;
the debug log stays English.

Still open:

- The library and the string table's shape (keys, plurals, interpolation), and how a missing key fails: *worth more brainstorming*
- How the formatters read the language while D88's duration forms and the `exportRules` gate hold, and how T-19's units stay reachable: *fine for grilling*
- The language follows the phone's or is a setting in the app: *fine for grilling*
- How the device-check toolkit pins a language, its labels and fixtures being English: *fine for grilling*
- How the native texts (the background-location permission string, the recording notification) are translated: *fine for grilling*
