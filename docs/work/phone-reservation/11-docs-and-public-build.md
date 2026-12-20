---
status: done
blocked_by: [03, 08, 09, 10]
---
# 11: the docs tell the new way, and a public build holds none of it

**What to build:** An agent that reads the device-check skill cold reserves, queues, works on the copy and releases. A build
made without the check-hooks flag holds no trace of the copy, the tag or the recovery.

- [x] The skill's steps, rules and command table tell the reservation, the queue, the copy, `release`, `recover` and `devcheck adb`; they forbid calling adb directly, and keep the owner's names and positions out of reports and Tickets
- [x] The brief for a dispatched check says who reserves, and that the code is handed over
- [x] ADR 0004 says the copy protects the owner's data, with the date and what it replaced
- [x] The glossary holds "Reservation" and "Check copy"
- [x] No living doc names `cleanup` or the prefix as a rule; dated notes and archived specs keep their words
- [x] A JavaScript bundle built without the flag holds neither "Check copy" nor a hook's name, and one built with it holds both; the two searches are quoted in the report
- [x] `npm run verify` is green

## Run notes

- 2026-12-19, from Task 03: the skill's `phone gone` rule has one exception to tell, `devcheck adb` gives adb's own exit code when the phone drops while adb runs. Other `adb shell ...` examples are still in the skill.
- 2026-12-19, from Task 05: the `state` row of the skill lacks the new `data:` line, and the `expo-file-system` note in `seams.md` does not name `src/checkHooks/`.
- 2026-12-19, from Task 07: the skill's rows for `reserve`, `release` and `build` are out of date.
- 2026-12-19, from Task 08: the skill still tells the prefix rule and the old `list`; `docs/architecture/debug-log.md` still names `cleanup`, and ADR 0004 the prefix rule.
- 2026-12-19, from Task 09: the skill has to tell the owner's ten minutes, the refusal "the owner took the phone back" and what the agent does then (queue, and start the check over), and that `tap` refuses what lies under the tag's button.
- 2026-12-19, from Task 10: `recover` prints the names of the owner's activities, which stay out of reports and Tickets; the skill's list of commands that start no recorder lacks `reserve`, `queue`, `release` and `recover`.
