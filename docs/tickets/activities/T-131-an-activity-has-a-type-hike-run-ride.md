---
category: enhancement
size: M
triage: needs-grilling
priority: next
origin: owner
filed: 2026-11-26
blocked_by: []
---
# T-131: an activity has a type (hike, run, ride)

An activity gains a **type**: the kind of outing it was (a hike, a run, a ride). It is stored with
the activity and known to a recording while it runs.

Why (owner, brainstorm of 2026-11-25): On Foot is meant as a flexible tracking app for walking,
running, cycling or anything else that follows a path, not a hiking app only. The type is the
concept the rest hangs on: which per-sport features show (splits for a runner, the next climb for a
hiker), which model an estimate uses, how the figures read (pace or speed). It is wanted early
because a type is cheap to add now and costly to retrofit once V0 has users with stored activities.

Found in the code (2026-11-25):

- No type exists. `activities` and `recording_sessions` (`src/data/db/schema.ts`) have no such
  column; an activity is implicitly a hike.
- `GLOSSARY.md` opens on "A hiking companion", and defines Walking time and Personal factor
  against "the standard hiking formula".
- Walking time is Tobler's hiking function (`src/elevation/tobler.ts`, read by
  `src/elevation/trailAhead.ts`) multiplied by the Personal factor, which
  `src/recording/personalFactor.ts` (`historyActivityIds`) derives from the 5 most recent saved
  activities of 2 km or more, whatever they were. A ride saved among them would skew the factor
  used on the next hike.
- `RECORDING_OPTIONS` (`src/recording/options.ts`) already carries `activity: 'fitness'`, the OS
  hint of the location port (`src/location/types.ts`): a naming neighbour, and where a type could
  drive that hint.
- The stop threshold is one constant (`src/recording/movingStep.ts`, 0.5 km/h).

Supposed, not checked: that a cycling or running estimate needs a different formula than Tobler
scaled by a factor.

Where it came from: a brainstorm on making the app extensible by plugins. Dropped there:
community plugins that run code (no sandbox on a location app, a frozen API, no native reach).
Left unfiled: declarative packs (a tile overlay, a static trail collection, a field set), and
internal slots that features register into (entity data, live readouts while recording), with
per-feature toggles. The type came out as the piece to do first, since a per-sport feature needs
the core to know the sport.

Neighbours (scan of 2026-11-26, none blocks): T-15 (edit an activity) is where a wrong type would
be corrected; T-13 (persons field) adds a column and a field to the same form; T-11 (GPX export)
and T-124 (Strava) would carry the type out; T-24 (import an activity) would need one; T-30, T-32,
T-19 and T-34 depend on it in principle (title wording, kcal model, pace or speed, stop threshold).

**Collision, 2026-11-26** (owner's ruling: kept as open decisions). The archived spec
`docs/specs-archives/2026-11-09-walking-time-ahead-design.md` rules that Walking time is one
formula (D86) and that the Personal factor reads the 5 most recent saved activities with no regard
to what they were (D87, D90, D92). An estimator per type, or a factor per type, revises those
rulings. T-31 (estimated time on trails) is written on the same premise, one estimator and one
factor, and a trail has no type.

**Note, 2026-11-28** (scan for T-132). T-132 (features: fields, sections, figures from one list) is blocked by this Ticket and keeps its choices per type. The type's column, form field and badge should be written so T-132's field registry can take them over, not as a second way of adding one.

## Open decisions

- Settled (owner, 2026-11-25): an activity has a type, and it is added before V0 reaches users.
- Whether the type is only stored and shown at first, or already drives behaviour (which features show, which estimate runs): *worth more brainstorming*
- The Personal factor per type, so a ride never feeds a hike's factor, which revises D87/D90/D92: *worth more brainstorming*
- An estimator per type in place of the one Tobler formula, which revises D86, and what a type with no estimator shows: *worth more brainstorming*
- Whether a trail has a type too, or T-31's estimate on a trail card takes the type from elsewhere: *worth more brainstorming*
- The list of types: a fixed set (which ones) or types the user can add: *fine for grilling*
- Where the type is chosen: before the recording starts, on the save form, or both with a default: *fine for grilling*
- The default for a new recording: the last type used, or always the same one: *fine for grilling*
- The backfill of activities already stored: all become hikes, or stay without a type: *fine for grilling*
- Where the type shows: the activity list item, the info sheet, the recording card: *fine for grilling*
- Whether the recording itself reads the type: the OS activity hint, the stop threshold: *fine for grilling*
- The glossary: the term for the type, and the rewording of "A hiking companion", Walking time and Personal factor: *fine for grilling*
