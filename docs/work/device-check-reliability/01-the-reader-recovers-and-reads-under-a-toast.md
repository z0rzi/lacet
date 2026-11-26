---
status: open
blocked_by: []
---
# 01: the reader recovers from a stale server and reads under a toast

Closes T-112. Spec: Implementation Decisions, "The reader".

**What to build:** if the reader server answers its status but two screen reads in a row fail,
it is restarted once and read again, and the restart is printed on stderr with the reason
`was answering its status but not reads`. If the read still fails after that restart, it fails
naming the restart, and there is never a second restart. A server that answers with an error is
not restarted. Screen reads succeed while an Android toast is up: the session's settings turn off
the server's toast capture. If the pinned server 10.6.6 has no such setting, the `mSealed` answer
is recognised and the read is tried again, and a run note says so.

- [ ] Test-first on the pure decision: a status that answers plus two failed source reads leads to one restart, then a retry
- [ ] A failure after that restart leads to the failure, with no second restart
- [ ] An answered error (`ReaderAnsweredError`) leads to no restart
- [ ] The session's settings turn off toast capture beside the zero idle wait, tested on the settings built. The setting's name is confirmed against the server's 10.6.6 source, or the fallback is tested on the `mSealed` answer
- [ ] The skill's reader paragraph says that a reader which answers but cannot read is restarted once
- [ ] `npm run verify` green
