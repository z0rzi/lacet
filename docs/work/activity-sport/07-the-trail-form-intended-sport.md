---
status: open
blocked_by: [04]
---
# 07: a trail is given its intended sport on import and on edit

Spec: Implementation Decisions, "The forms" (trail) and "Check hooks".

**What to build:** the trail form, the one import and "Edit trail" share, has a required Sport row.
On import it opens on the last sport used; on edit, on the trail's own. Importing and updating a
trail store it. The `import-gpx` check hook takes an optional sport, hike when absent, and refuses
one that is not a code; the toolkit's command follows. With 04 in place, a recording started on
that trail opens the start sheet on its intended sport.

- [ ] Test-first: an imported trail carries the sport chosen, and an updated trail the new one
- [ ] The form cannot be saved without a sport, and never opens without one selected
- [ ] `import-gpx` parses a sport, defaults to hike, and refuses an unknown one
- [ ] The three import entries (the Trails screen, a share, a native intent) reach the same form with its Sport row
- [ ] `npm run verify` green
