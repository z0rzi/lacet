---
category: enhancement
size:
triage: needs-triage
priority:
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
  (`tools/device-check/deleteDialog.ts:8`, the `ui-*.xml` fixtures, the `DEVCHECK ` prefix). With
  the language following the phone's locale, a check needs a pinned language.
- The Android permission string is in `app.config.ts`, outside any JS string table. So is the
  recording notification's text, a constant in `src/recording/options.ts` handed once to the
  location port.

Neighbours, none ruled: T-19 (units) lands in the same formatter layer, which should leave a unit
system reachable; T-131 rewords strings this would translate; T-132 (T-85 folded into it) replaces the notification text;
T-131 generates a default title (T-30, folded there).
