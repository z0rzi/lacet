---
category: enhancement
size: M
triage: needs-grilling
priority: next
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

Wanted (rewritten 2026-12-07, see the note below): a crash or an unhandled error on a user's phone
is noticed at the next launch, which offers the walker to send a report to the developer by email;
the report never carries a coordinate.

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

**Triage, 2026-12-07.** Confirmed: no crash or error-reporting package in `package.json`;
`ErrorBoundary` and the uncaught handlers write to the local debug log only. No other Ticket asks
for remote reports; the overlaps above stand.

**Note, 2026-12-07** (brainstorm on publication and revenue). The app is to be published with no
server beyond tile hosting, and "your position and your hikes never leave your phone" as its pitch
(T-150). The owner ruled: no crash service. The app notices a crash or an unhandled error at the
next launch and shows a notice with a "Send crash report" button; the report goes to the owner by
email, so the walker sees what they send. No reporting SDK, no key, no endpoint. This replaces
"with no action from the user", and what the scan read about a crash SDK's `seams.ts` entry and a
remote reporter falls with it; the Play data-safety form and the privacy policy (T-154) still name
the report the walker chooses to send. Supposed, not checked: what a crash leaves for the next
launch to find (the debug log's entries, an uncaught handler's marker), given that a system kill
leaves no entry.

## Open decisions

Settled, 2026-12-07 (owner): wanted at `now`; never a coordinate off the phone; works in the
headless runtime; no key in the tree.

Settled, 2026-12-07 (owner, brainstorm on publication and revenue): no crash service and no SDK; noticed at the next launch, sent by the walker by email; the `seams.ts` entry for a crash SDK is moot.

Still open:

- How a crash is noticed at the next launch: what the crashed run leaves behind, in the main and the headless runtime: *fine for grilling*
- What the report holds (the debug log's recent entries, the device header, the error's class or a scrubbed message), the email address, and how the email is composed (share sheet, `mailto:`): *fine for grilling*
- Whether handled failures are sent beside crashes, and with which fields (T-101's `errorCode`): *fine for grilling*
- How an error's message is scrubbed, or whether only its class leaves the phone: *fine for grilling*
