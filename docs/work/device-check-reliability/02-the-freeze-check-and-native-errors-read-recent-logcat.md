---
status: open
blocked_by: []
---
# 02: the freeze check reads recent logcat, and `native-errors` prints the real launch time

Closes T-113. Spec: Implementation Decisions, "The freeze check" and "`native-errors`".

**What to build:** the reader's freeze check reads only the last 5 minutes of logcat, on the phone's
clock, so it finishes within its timeout whatever the buffer's size. `native-errors` prints as On
Foot's start the time of the first `launch cold start` entry in the pid's own logcat dump. When
there is no such entry it prints `start not in logcat`, and still lists the errors. `ps -o STIME=`
is no longer used. The recognition of a `launch cold start` entry is one predicate beside the app
log's entry parser, used both by the build-identity reading of the capture and by
`native-errors`. Do that extraction first.

- [ ] The cold-start predicate is shared: the build-identity reading uses it, and no second copy of the cold-start string exists. The build-identity tests are still green
- [ ] Test-first: the freeze check's logcat command is bounded by `-T` at a time 5 minutes before the phone's current time
- [ ] Test-first: a threadtime dump holding a `launch cold start` entry gives that entry's time, and one without gives none
- [ ] The report's first line prints the launch time, or `start not in logcat`
- [ ] `npm run verify` green
