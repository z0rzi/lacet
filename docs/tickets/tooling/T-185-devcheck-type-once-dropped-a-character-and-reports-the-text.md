---
category: bug
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-13
from: elevation-door
blocked_by: []
---
# T-185: devcheck type once dropped a character, and reports the text as sent

In elevation-door's final check, 2026-12-13, `devcheck type 'DEVCHECK ElevBea'` into the People page's
rename box arrived as "DVCHECK ElevBea" (one `E` missing). The second try was right. Seen once, cause
unknown. The command returns once the text is sent, without a read after, so nothing says that a
character is missing: a name typed wrong can lose its `DEVCHECK ` prefix, which `cleanup` finds it by.

To reproduce: no sure way; type the same text several times into that box and read it back.

**Triage, 2026-12-20.** Confirmed in the code: `type` sends the text with `input text` and reads nothing after.
Why a character was lost stays unknown; the fix does not need it, since what matters to a check is that a wrong
text is never reported as sent.

## Brief

**Summary:** `devcheck type` reads the field back, and fails when it does not hold the text typed.

**Current behaviour:** `type` returns once the text is sent. On 2026-12-13 "DEVCHECK ElevBea" arrived as
"DVCHECK ElevBea" and was reported as sent; a name without its `DEVCHECK ` prefix is missed by `cleanup`.

**Desired behaviour:**
- After typing, the focused field is read until its text settles, and compared with what it held before plus
  what was typed.
- A match reports success as today. A mismatch fails, and prints the text expected and the text found; the
  field is left as it is.
- A field whose text cannot be compared (a password field, a field that lost the focus) is said to be unchecked,
  not reported as right.

**Key interfaces:**
- The `type` command, beside `typingScript` and `focusedField`
- A pure comparison of the field before, the text typed and the field after. An empty field reads its hint as
  its text, as `clearScript` already notes

**Acceptance criteria:**
- [ ] Test-first on the comparison: a missing character is a mismatch naming both texts; typing after existing text, and into an empty field that shows its hint, match
- [ ] `type` exits with an error on a mismatch, also as a `do` step
- [ ] The device-check skill's line on `type` says it checks the field
- [ ] `npm run verify` green
- [ ] Device: `type 'DEVCHECK Abc'` into an empty name field reports success

**Out of scope:**
- Finding why a character was lost, and typing again by itself
