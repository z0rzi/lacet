---
category: bug
size:
triage: needs-triage
priority:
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
