---
category: bug
size:
triage: needs-triage
priority:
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
