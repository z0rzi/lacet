---
category: bug
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-12-19
from: phone-reservation
blocked_by: []
---
# T-205: Android's backup has never carried the owner's hikes, and should carry them from phone to phone only

Raised on 2026-12-19 by the whole-branch review of phone-reservation. Not verified.

`app.config.ts` does not set `android.allowBackup`, which Expo sets to true when absent. Android's automatic
backup takes an app's files up to 25 MB, and past that backs up nothing. Kept copies lie in the app's files
(`check-copies/`), each about the size of the owner's database (2.8 MB), for seven days: ten checks or so in a
week could pass the limit, and the owner's own data would then have no backup.

To find out: whether the owner's phone backs the app up today (`dumpsys backup`, and Android's backup
settings), then what it does past the limit. A fix would keep `check-copies/` out of the backup, by a backup
rule or by a folder Android never backs up.

## Triage (2026-12-20), read on the owner's phone, nothing changed there

- The generated manifest holds `android:allowBackup="true"`; `app.config.ts` sets nothing about backup, and the
  app declares no backup rule.
- `dumpsys backup`: the Backup Manager is enabled, with Google's transport. Its "Ever backed up" list holds 58
  packages and the app is not among them, so Android has never backed it up. The app sits in the full backup
  queue with the time of its last install.
- Why is not shown. The likely reason: the app's data was about 1.1 GB on 2026-11-26 (T-126), mostly the map
  provider's tiles, far past the limit this Ticket names. Where those tiles lie in the app's folders was not
  read (the build is not debuggable).
- So the check copies are not what stops the backup: there is none to stop. The claim as filed is refuted, and
  the finding under it is larger: the owner's hikes have no backup today.

Ruled by the owner, 2026-12-20: Android carries the hikes and the settings from one phone to the next, and
nothing to a cloud backup, which would put a walker's hikes on Google's servers against "your hikes never
leave your phone" (T-150).

## Brief

**Summary:** Android carries the walker's trails, activities and settings to a new phone, and nothing of the
app to a cloud backup.

**Current behaviour:** backup is allowed with no rule, so Android would take every file of the app, map tiles
and check copies included. On the owner's phone it has never backed the app up.

**Desired behaviour:**
- A cloud backup holds nothing of the app.
- A transfer from one phone to another carries the owner's database and the stored preferences, and nothing
  else: no map tile or map cache, no check copy, no hook folder, no log capture.
- An Android version that cannot tell a transfer from a cloud backup carries nothing.
- The rules come from the app's config, so a regenerated `android/` holds them (T-208).
- A phone that received the data shows the trails and the activities with no offline map, as trails not yet
  downloaded.

**Key interfaces:**
- `app.config.ts`, and a config plugin beside the one that draws the lace: the manifest's backup rules and
  their two resource files

**Acceptance criteria:**
- [ ] Test on the plugin: the manifest it makes names the rules, cloud backup includes nothing, and a device transfer includes the database and the preferences only
- [ ] The check copies' folder and the map provider's files are in neither rule
- [ ] `docs/architecture/` says what leaves the phone by Android's own means, and what does not
- [ ] `npm run verify` green
- [ ] Device: the manifest of the build installed on the phone holds the rules
- [ ] **User:** at the next change of phone, the trails and the activities are there after Android's transfer

**Out of scope:**
- Why Android never backed the app up
- How many check copies are kept, and for how long
- The one-time copy of the data to the new app id (T-136)
- The privacy policy's wording (T-154)
