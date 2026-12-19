---
category: bug
size:
triage: needs-triage
priority:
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
