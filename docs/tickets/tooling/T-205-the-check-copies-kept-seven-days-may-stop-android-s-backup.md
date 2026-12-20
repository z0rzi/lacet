---
category: bug
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-12-19
from: phone-reservation
blocked_by: []
---
# T-205: the check copies kept seven days may stop Android's backup of the owner's data

Raised on 2026-12-19 by the whole-branch review of phone-reservation. Not verified.

`app.config.ts` does not set `android.allowBackup`, which Expo sets to true when absent. Android's automatic
backup takes an app's files up to 25 MB, and past that backs up nothing. Kept copies lie in the app's files
(`check-copies/`), each about the size of the owner's database (2.8 MB), for seven days: ten checks or so in a
week could pass the limit, and the owner's own data would then have no backup.

To find out: whether the owner's phone backs the app up today (`dumpsys backup`, and Android's backup
settings), then what it does past the limit. A fix would keep `check-copies/` out of the backup, by a backup
rule or by a folder Android never backs up.
