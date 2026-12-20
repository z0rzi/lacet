---
category: bug
size: S
triage: ready-to-implement
priority: later
origin: agent
filed: 2026-12-13
from: elevation-door
blocked_by: []
---
# T-186: the architecture gates miss an import with a quote in its braces, a backtick path or a comment

`SPECIFIER` in `src/architecture/importResolution.ts` is the scan the import-graph gates share (module
entries, feature folders, cycles, headless entry, the data layer's reach). It finds no specifier at all in:

- a multi-line import with a quote or an apostrophe between its braces:
  `import {\n  // effort's codes\n  EFFORTS,\n} from '../features/effort/effort'`;
- a dynamic import with a backtick path: ``import(`../features/effort/effort`)``;
- a dynamic import with a comment before its path: `import(/* c */ '../features/effort/effort')`.

Reproduced 2026-12-13 by calling the regex on these strings: each gives `[]`, where a plain import
gives its path. Such an import passes every gate, whatever it reaches.

The import rules (`src/architecture/importRules.ts`) have a regex of their own, `importPattern`, with
a gap of the same kind: `import('react')` in a file of `src/elevation/` raises nothing. Reproduced the
same day. Fixing `SPECIFIER` does not fix it.

Read in the code, not reproduced: `resolveImport` also skips a specifier ending in `.js`, and a
platform file named without its suffix. No import in `src` or `app` had either form when this was
found.

`blankComments` (`src/architecture/sourceText.ts`) may cover the two comment cases.

**Triage, 2026-12-20.** Confirmed in the code: `SPECIFIER` and `importPattern` are as described. `blankComments`
is used by two other gates and by neither of these.

## Brief

**Summary:** the architecture gates see every form of import, through one reader of specifiers.

**Current behaviour:** the import-graph gates (`importSpecifiers`) find nothing in an import with a quote or an
apostrophe in a comment between its braces, in a dynamic import with a backtick path, or with a comment before
its path. The import rules have a regex of their own, `importPattern`, which misses `import('react')`. Such an
import passes every gate.

**Desired behaviour:**
- Each of these forms is found, as the plain form is: static, `export … from`, bare, `require` and dynamic
  imports, over one line or several, with comments anywhere in them, the path in quotes or in backticks with no
  substitution.
- A path that is computed (a backtick path with `${}`, a variable) is reported by a gate, not passed in silence.
- An import written inside a comment or a string is not one.
- The import rules read the same specifiers as the graph gates, so the two cannot differ again.

**Key interfaces:**
- `importSpecifiers` and `runtimeImportSpecifiers`: what they find
- `findImportRuleViolations`: reads specifiers in place of `importPattern`
- `blankComments`: may serve the comment cases

**Acceptance criteria:**
- [ ] Test-first: the three forms of this Ticket give their path. Each gives nothing today
- [ ] `import('react')` in a file the rules keep React out of is a violation
- [ ] A type-only import is still left out of the runtime graph
- [ ] A commented-out import gives nothing
- [ ] `npm run verify` green; a violation this uncovers in today's code is fixed at its source or reported, never exempted to pass

**Out of scope:**
- Specifiers ending in `.js` and platform files named without their suffix, which no file uses
