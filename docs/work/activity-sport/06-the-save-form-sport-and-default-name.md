---
status: open
blocked_by: [04]
---
# 06: the save form shows the sport and opens on a default name

Spec: Implementation Decisions, "The forms" (save activity) and "Check hooks"; Rulings revised, the
empty name. This is T-30, folded into T-131.

**What to build:** the save form has a Sport selector, on the recording's sport, and the activity
is saved with the sport chosen there, which also becomes the last sport used. The name opens on the
default name, a pure function of the sport, the linked trail's name and the start date: "<Sport>
along <trail>", or "<Sport> on <date>" in the app's date format when there is no trail or its name
is empty. While the field still holds a default name, a change of sport replaces it; once the user
has edited it, it is left alone. "Name and effort are needed" stands. The `record-save` check hook
takes an optional sport that replaces the recording's, and refuses one that is not a code.

- [ ] Test-first: the default name is "<Sport> along <trail>" with a trail, and "<Sport> on <date>" without one or with an empty trail name
- [ ] The name follows a change of sport while it is a default name, and stops once edited, even if edited back to nothing
- [ ] The activity saved carries the sport chosen on the form, whatever the session's was
- [ ] `record-save` parses a sport, keeps the recording's when absent, and refuses an unknown one
- [ ] `npm run verify` green
