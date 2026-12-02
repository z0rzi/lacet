---
status: open
blocked_by: []
---
# 01: every activity, recording and trail has a sport, read from one list

Spec: Implementation Decisions, "The sport" and "Storage" (the columns and what carries the sport).
ADR 0005.

**What to build:** the sport module and its storage, with nothing on screen yet. The module holds
the five sports in order (walk, hike, run, trail run, ride), each with its stable code, name, title
form, Material Community icon, starting factor as a speed on the flat (none for ride) and
pace-or-speed default, and exposes the sport as an enum field whose colour is the accent for every
value. One function reads a stored value and gives hike for anything that is not a code. The three
tables gain their sport column, not null, hike by default, through a generated migration; the
activity, its summary and overview row, the recording session, the trail and its summary carry the
sport; the repositories map it through the module's reading function, and creating an activity or a
trail and starting a session accept it, hike wherever no caller gives one yet. An architecture gate
goes red on any file outside the module that compares a value to a sport's code or switches on one.

- [ ] Test-first: the list holds the five codes in order, and each sport has a name, a title form and an icon that exists in the Material Community set
- [ ] The starting factors convert to 5, 5, 8.5 and 10 km/h on the flat for walk, hike, trail run and run, against Tobler's own flat speed; ride has none
- [ ] Reading an unknown stored value, an empty one included, gives hike and never throws
- [ ] The mapping and repository tests read the sport from a row and write it with an activity, a session and a trail
- [ ] The migration adds the three columns without rebuilding a table
- [ ] The gate is with the other architecture gates, fails on a fixture that compares to a code, and passes on the codebase
- [ ] `npm run verify` green
