---
category: enhancement
size:
triage: needs-triage
priority: now
origin: agent
filed: 2026-11-28
blocked_by: []
---
# T-139: crashes and unhandled errors on a user's phone reach the developer

Found on 2026-11-28, reading the repo for what separates it from a first publication. Priority
`now` on the owner's word, the same day.

No crash or error leaves the phone today. The diagnostics are the local debug log (`src/log`,
Settings → Debug log, shared by hand through `Share.share`), `src/components/ErrorBoundary.tsx`,
and native errors in logcat. `docs/architecture/debug-log.md` says so itself: the log "exists
because the app has no backend to report crashes to". With users who are not the owner, a crash
is known only when one of them thinks of sending the log.

Wanted: crashes and unhandled errors on a user's phone reach the developer with no action from
the user, and never carry a coordinate.

What the scan read, not checked further:

- "No coordinates, ever" (`debug-log.md`). A message may quote the data at fault, and uncaught and
  render errors log `{ message, stack }`, so an uncaught error's message can hold a coordinate:
  what is sent off the phone is scrubbed, or carries the class only.
- Known limits of the log that this faces too: unhandled promise rejections are not captured in
  release, and a system kill leaves no entry.
- A recording's deliveries run in a headless runtime (`src/bootstrap`): the reporter works there
  too.
- A crash SDK is a native SDK: a new entry in `src/architecture/seams.ts` in the same change.
  `logErrorDetail.test.ts` bans `.message` and `.stack` outside `LOG_MESSAGE_EXEMPT`.
- The repo is public: no DSN or key in the tree.
- `debug-log.md` is rewritten in the same change, its premise being gone.

Not decided: which service (Sentry, Crashlytics, a self-hosted one), whether the user opts in,
whether handled failures are sent beside crashes. A remote reporter also has to be declared in the
Play Store's data-safety form and the privacy policy.

Overlaps found by the scan on 2026-11-28, not ruled by the owner:

- T-9: a reporter started before the migrations gate closes half of it (the developer learns of a
  migration failure); its other half, readable in the debug log, stays.
- T-111's open decision to put the manufacturer in the log's header (`src/log/deviceInfo.ts`): a
  report's device header comes from the same file.
- T-101 defines what a handled failure may carry (`errorCode`, never data); a report of handled
  errors sends the same fields.
- T-124 (Strava) is the other automatic upload, and names the shape to reuse: `src/net/gate.ts`,
  the mobile-data consent, a failed state with Retry.
