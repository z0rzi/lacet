---
status: open
blocked_by: [01]
---
# 04: ▶ opens the start sheet, and the recording carries the sport chosen

Spec: Implementation Decisions, "Starting, and changing the sport" (▶, the start sheet, "Start
now") and "Storage" (the last sport used); Failure modes, the first five rows. Read the Expo docs
of the pinned SDK before touching the sheet.

**What to build:** ▶ with a session already there goes to the save form as today. Otherwise it runs
the prompts of today's start gate; a refusal shows today's alert, and "ready" presents the start
sheet, the app's modal sheet holding the sport's selector and "Start now". The sheet opens on the
selected trail's intended sport, else on the last sport used, a persisted preference that is hike
until set; that choice is a pure function. Closing the sheet records nothing. "Start now" starts
the recording with the sport, through the existing start, and the session is created with its sport
in the write that creates it. The start logs its sport and stores it as the last sport used. The
`record-start` check hook takes an optional sport, hike when absent, and refuses one that is not a
code; the toolkit's command and the device-check skill's text follow.

- [ ] Test-first: the preselection gives the selected trail's intended sport, and the last sport used when no trail is selected
- [ ] A start with a sport creates a session carrying it, and a relaunch hydrates the same sport
- [ ] A refused gate creates no session; two concurrent starts create one
- [ ] The last sport used is persisted, and is hike on a fresh install
- [ ] The start's log line names the sport and no coordinate
- [ ] `record-start` parses a sport, defaults to hike, and refuses an unknown one; existing check plans run unchanged
- [ ] "Start now" and the sheet's controls carry accessible labels
- [ ] `npm run verify` green
