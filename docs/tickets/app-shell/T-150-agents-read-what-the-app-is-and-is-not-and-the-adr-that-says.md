---
category: docs
size: S
triage: needs-grilling
priority: next
origin: owner
filed: 2026-12-07
blocked_by: [T-147, T-149]
---
# T-150: agents read what the app is and is not, and the ADR that says why

From the brainstorm on publication and revenue, 2026-12-07. The owner wants the product direction
settled that day to stick, "to be read by AIs": every agent working on the repo should know what is
being built, so that no session proposes a trail database or an ad SDK in good faith.

Decided that day: not a `MISSION.md` (nothing imports it, so an agent reads it only once drift has
started) and not `CLAUDE.md` (it holds `@AGENTS.md` only). Instead:

- **A short "What we're building" section in `AGENTS.md`**, the one file every agent loads, about
  ten lines, each a constraint a change can be checked against. Its content, as landed:
  - free and open source (the licence of T-147); "bring your own trails": plan anywhere
    (gpx.studio), hike here;
  - a walker's position and hikes never leave the phone; the tile host sees the area viewed, never
    the position;
  - no server beyond tile hosting, the relay of T-135 that stores nothing and reads nothing, and the
    Strava token endpoint of T-124;
  - no trail database, no community heatmap, no ads, no account;
  - no link to another payment method in the Play build (T-149);
  - Android only for now.
- **An ADR in `docs/adr/`** for the reasons and the alternatives rejected, so they are not proposed
  again: an own or crowdsourced trail database (no content race to win, moderation and legal load,
  against the privacy pitch), a community heatmap (the same fork), a paid app or paid tier, ads,
  Mapbox in the published app (offline tiles billed per request), caching paid tiles to serve them
  again (against every provider's terms), an own route planner (a routing server, and a competitor to
  gpx.studio), route suggestions.

Writing the `AGENTS.md` part goes through the `writing-for-agents` skill. It waits on T-147 and
T-149, whose outcome changes lines of it.

## Open decisions

Settled, 2026-12-07 (owner): a short section in `AGENTS.md` plus an ADR; no `MISSION.md`.

- The section's exact lines, and where in `AGENTS.md` it sits: *fine for grilling*
- Whether the positioning (gpx.studio, the local launch) belongs in the ADR or stays out of the repo's agent docs: *fine for grilling*
