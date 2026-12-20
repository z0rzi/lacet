---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-12-19
from: activity-tags
blocked_by: []
---
# T-198: devcheck tap lands on another app's floating window drawn over On Foot's control

Seen on 2026-12-19, in activity-tags' final device check (evidence
`.scratch/device-checks/2026-12-19/`, shots 12 to 16).

On the save form, with the keyboard up and the form scrolled so "Add a tag" sat at about y 1288,
`devcheck tap 'Add a tag'` tapped (930,1288). The owner's dictation app (`com.zorzi.papote`) had
its floating voice bubble over that point (about y 1180 to 1370), so the tap reached the bubble,
not On Foot: the dictation app started listening on the microphone, for about 4 min 20 s
(`dumpsys audio`: `rec update … 17:11:05 … pack:com.zorzi.papote`, `rec stop … 17:15:25`), until
it stopped by itself. Nothing was dictated into a field.

`tap` finds its target in On Foot's own window dump and reports the tap as sent; it does not see
a window of another app drawn over that point, so it cannot refuse or warn. A tap meant for the
app under check reaching another app is outside what a check may do (the skill's rules), and here
it turned on a microphone.

To reproduce: with an app that draws a floating overlay (a chat head, a dictation bubble) placed
over an On Foot control, `devcheck tap '<that control's label>'`.

**Triage, 2026-12-20.** Confirmed in the code: the judge of a tap (`tapTarget`) reads only Lacet's own window
dump, and refuses one case, a touch that would land on the check copy's "Back to my data" button. T-183 is
merged here (owner): on the save form with the keyboard open, `tap '4 stars'` landed on Gboard's toolbar,
since the dump still lists a control the keyboard hides. Same cause, so one rule covers both. The keyboard's
area is already read from `dumpsys window` for `scroll` (`keyboardArea`, T-172).

## Brief

**Summary:** `devcheck tap` refuses a touch that would land on anything drawn over Lacet's control: the
keyboard, or another app's window.

**Current behaviour:** `tap` finds its target in Lacet's window dump and touches its centre, whatever lies
over that point. With the keyboard open it hits a key or the keyboard's toolbar; with another app's floating
window there it reaches that app (on 2026-12-19, a dictation app that turned the microphone on for 4 minutes).
Either way the tap is reported as sent.

**Desired behaviour:**
- Before the touch, `tap` reads what covers the point. Under the open keyboard, or under a touchable window of
  another app, it sends nothing and fails with a message naming what covers the control: for the keyboard it
  says to close it with `back` first, for a window it names the package that owns it.
- A window that takes no touch, and the system's own bars away from the point, refuse nothing.
- A control partly covered, whose centre is free, is tapped as today.
- What cannot be read is a refusal that says so, never a tap sent blind.
- Every command that touches a labelled control (`tap` as a `do` step included) goes through the same rule.

**Key interfaces:**
- `tapTarget`: gains what covers the screen, beside its refusal for the owner's button
- `keyboardArea` / `parseKeyboardArea`: reused as `scroll` uses them
- A pure reader of the windows over the app, from `dumpsys window`, tested on a captured fixture

**Acceptance criteria:**
- [ ] Test-first on `tapTarget`: a target whose centre is under the keyboard is refused, and the message says to close it with `back`
- [ ] A target whose centre is under another app's touchable window is refused, and the message names the package
- [ ] A target with its centre clear of both is tapped, the keyboard open or not
- [ ] Another app's window that takes no touch does not refuse the tap
- [ ] The device-check skill says what `tap` refuses and what to do then
- [ ] `npm run verify` green
- [ ] Device: on the save form with the keyboard open over the stars, `tap '4 stars'` is refused; after `back` it sets the rating

**Out of scope:**
- Closing the keyboard or moving another app's window by itself
- `flick`, `drag` and raw touches, which name no control
