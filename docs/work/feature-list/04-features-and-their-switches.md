---
status: open
blocked_by: [03]
---
# 04: Settings has a Features page, and a feature's switch hides its field everywhere

**What to build:** the walker opens Settings, taps Features, and sees the app's features, each with
its icon, its name and a line of description. Effort and Description carry a switch. Turning one
off removes its field from the save form and its values from every card and list row, at once;
turning it on brings the stored values back. The switches survive a restart. The spec's "The
feature list", "The switches", "The Features page" and "Failure modes" hold the decisions.

- [ ] The feature list is one module with seven entries (Time, Distance, Pace, Elevation, Ahead, Effort, Description), each with a stable code, a name, an icon, a description, whether it has a switch and whether it starts on; a test fails when one lacks a name, an icon or a description, or repeats a code
- [ ] Each registry field names its feature, and Effort and Description each declare their field as an output
- [ ] A pure function says whether a feature is on: always for one with no switch, else the stored choice, else its default
- [ ] A pure function says whether a row shows a switch: only for a feature that has a switch and declares an output; tested for Time (none), Pace (none yet) and Effort (one)
- [ ] The preferences store persists the switches as differences from the defaults only; a toggle back to the default removes the entry
- [ ] Hydration drops a code that is not a switchable feature and a value that is not a boolean, and a failed hydration reads every feature at its default
- [ ] Turning a feature on or off writes one `info` line to the debug log with the feature's code and its new state
- [ ] The Settings page scrolls and has a Features row that opens the page
- [ ] The Features page lists the features in the list's order with icon, name and description, a switch on Effort and Description, and a line at the top saying the cards and the pill are arranged from the card's Edit
- [ ] The existing Settings row component carries the subtitle and the trailing control; no second row component exists, and a switch row is labelled by its feature's name and exposes its state to accessibility
- [ ] The save form asks only the fields whose feature is on, in the registry's order; a field not asked is saved as null
- [ ] With Effort off, the effort badge is absent from the activity's card and list row for an activity that has one stored; with it on again the badge is back
- [ ] With Description off, the description field and an activity's text are absent; with it on again the stored text is back
- [ ] `npm run verify` is green
