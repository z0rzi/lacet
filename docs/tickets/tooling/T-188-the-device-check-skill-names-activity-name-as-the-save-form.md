---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-12-14
blocked_by: []
---
# T-188: the device-check skill names Activity name as the save form's tap target, a placeholder no read shows once the name is filled

From the retro of rating-and-weather (2026-12-14). In the device check of 2026-12-14 (T-146's
toolkit, the four owed rating-and-weather claims) the agent reported: "**'Activity name' is not a
label on screen**: it is only the field's placeholder. I tapped the field by its default text
instead." and "**The Save activity button needed a `scroll down`** before I could tap it."

The skill's Test data (`.claude/skills/device-check/SKILL.md`, the paragraph "A claim about the record
button, the paused controls or the save form drives them with `tap`", about line 344) names "the
form's **Activity name**" as a tap target, then **Save** or **Save activity**. In the app,
"Activity name" is the name field's `placeholder` (`src/activities/ActivityForm.tsx:116`): the save
form opens with the default name in the field ("Hike along DEVCHECK …"), so the read shows that text
and no "Activity name". The field answers to `tap` by its text, which is the default name.
"Save activity" (`ActivityForm.tsx:126`) ends the form under its fields, below the screen with the
rating and weather rows added, so it takes a `scroll down` first.

Nothing ties the skill's tap targets to the app's labels: `tools/device-check/__tests__/usage.test.ts`
holds the command table against the toolkit's usage text, and no test reads the labels the skill
tells an agent to tap.

## Brief

**Summary:** the skill's save-form path names tap targets the screen shows, and a test keeps every tap
target the skill names tied to a label or a text in `src`.

**Current behaviour:** the skill sends an agent to tap **Activity name**, which no read shows once the
form has its default name, and to tap **Save activity** without saying it sits below the screen.

**Desired behaviour:**
- The save-form path says to tap the name field by its text (the default name, "<Sport> along
  <trail>"), then `clear` and `type`, and to `scroll down` to **Save activity** (or tap the header's
  **Save**).
- A test reads the tap targets the skill names in bold in its Test data and checks that each is an
  `accessibilityLabel`, a `placeholder`-free text or a title in `src`, so a renamed label in the app or
  a wrong one in the skill goes red. How the test picks the targets out of the prose (a marked list, a
  fixed paragraph) is the builder's call.

**Acceptance criteria:**
- [ ] The skill's save-form path no longer names **Activity name** as a tap target, and says how the name field and **Save activity** are reached
- [ ] A test fails when the skill's Test data names, as a tap target, a label no `accessibilityLabel` or text in `src` carries (shown red on **Activity name** before the fix)
- [ ] `npm run verify` is green
