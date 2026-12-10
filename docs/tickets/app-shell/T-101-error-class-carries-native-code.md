---
category: enhancement
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-11-14
from: "code review of DUP-2 ([[2026-11-14-full-review]])"
blocked_by: []
---
# T-101: a native rejection reaches the debug log as `errorClass: 'Error'`, its code dropped

**Severity** (before the migration): minor.

Since DUP-2, every handled failure logs `{ errorClass: errorClass(error) }`, the error's `name`
(`src/log/errorClass.ts:2-4`). Expo's `CodedError` never sets `name`
(`node_modules/expo-modules-core/src/errors/CodedError.ts:6-13`), so a rejection from an Expo
module logs `'Error'`, the same class as any other failure. That covers the GPX read cause
(`app/trail/new.tsx:43`, a permission error and a missing file read the same), the SQLite reads
behind the list loads and saves, and the location stream start. Before DUP-2 the message told
these apart. It could also quote data, which is why it went.

`CodedError` carries a `code` (`ERR_INTERNAL_SQLITE_ERROR`; Kotlin `CodedException`s with no code
take one from their class name, e.g. `expo-sqlite`'s `OpenDatabaseException`,
`node_modules/expo-sqlite/android/src/main/java/expo/modules/sqlite/SQLExceptions.kt:8`). A code is
a fixed identifier, never the data at fault, so it fits the rule in `docs/architecture/debug-log.md`
"Errors in the log".

Possible fix: `errorClass` returns the code when the error has a non-empty string `code`, and the
name otherwise. The rule's wording and `errorClass`'s tests change with it. Before building, check
on device that a rejected native call reaches JS with `code` set (one forced failure, e.g. a GPX
import of a file that was deleted).

## Triage (2026-11-24)

Confirmed from the source of expo-modules-core 57.0.11, so the device check proposed above is not
needed for Expo modules: `AsyncFunctionComponent` rejects with `toCodedException()`, `Promise.reject`
passes `exception.code`, and the C++ callback builds `ExpoModulesCore_CodedError(code, message)` in
JS. A `CodedException` with no explicit code takes `ERR_` plus its class's `simpleName`; any other
throwable becomes `ERR_UNEXPECTED`. Release minify is off today; turning R8 on would obfuscate the
inferred codes. Non-Expo modules (React Native core, Mapbox) are outside this proof.

`errorClass` has no test of its own; 14 test files assert its values, and the `logErrorDetail`
gate enforces logging through it (39 call sites). T-116 needs the code to name its cause.

**Triage, 2026-12-10.** T-136 may turn R8 minify on for the release; this Brief assumes it stays off.

## Brief

**Summary:** A failure logged with its error class also carries the error's code when it has one, so native rejections can be told apart in the debug log.

**Current behaviour:** every handled failure logs `{ errorClass: errorClass(error) }`, the error's `name`. Expo's `CodedError` never sets `name`, so every rejection from an Expo module (GPX read, SQLite, location start) logs `errorClass: 'Error'` and nothing else.

**Desired behaviour:** beside `errorClass`, which keeps its meaning, the entry carries `errorCode` when the error has a `code` that is an identifier: a string matching `^[A-Z][A-Z0-9_]*$` (`ERR_FOREGROUND_SERVICE_START_NOT_ALLOWED`, `ERR_UNEXPECTED`). Anything else in `code` (free text, a number, empty) is left out, so the log still never quotes data. An error with no code logs as today.

**Key interfaces:**
- `errorClass` (`src/log`): unchanged; a sibling gives the code, or one helper gives both fields: the agent picks, and every call site goes through it
- the `logErrorDetail` architecture gate: enforces the new form wherever it enforces `errorClass` today
- `docs/architecture/debug-log.md`, "Errors in the log": the rule names `errorCode` and why a code is never data

**Acceptance criteria:**
- [ ] Test-first: an error with `code: 'ERR_SOMETHING'` logs `errorCode: 'ERR_SOMETHING'` beside `errorClass`. Fails today
- [ ] A `code` that is not an identifier (`'disk full at /data/…'`, `42`, `''`) is not logged
- [ ] An error with no `code` logs exactly as today; the existing `errorClass` assertions pass unchanged
- [ ] The debug-log doc's rule describes `errorCode`, and notes that inferred codes depend on minify staying off
- [ ] `npm run verify` green

**Out of scope:**
- Logging the error's message
- T-116's fix
