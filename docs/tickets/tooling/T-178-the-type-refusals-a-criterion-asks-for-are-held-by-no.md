---
category: tests
size: S
triage: ready-to-implement
priority: next
origin: agent
filed: 2026-12-13
from: docs/specs-archives/2026-12-11-feature-folders.md
blocked_by: []
---
# T-178: the type refusals a criterion asks for are held by no committed test

From the retrospective of feature-folders (squashed `00cef5d`). Its Task 02 had two criteria
that only the type checker can hold: "a field declared without its storage, or a column field
given a links input, is refused by tsc" and "a misspelt column or code in a consumer is a tsc
error". They were proven once, by an uncommitted probe, `.scratch/typecheck/refusals.ts` (11
expected errors, run against its own `tsconfig.json`), then left unguarded. The repo holds no
`@ts-expect-error` anywhere (checked 2026-12-13, `src/` and `tools/`), so a later loosening of
`FeatureDeclaration` (`src/features/feature.ts`), the field types (`src/fields/field.ts`) or the
derived types keeps `npm run verify` green.

The derived types, where they are today: `FieldValues` and `NamedLinksPairCode`
(`src/fields/storedFields.ts`), `EnteredValues` (`src/fields/fields.ts`), `Effort`
(`src/features/effort/effort.ts`), `SwitchableFeatureCode` and `FeatureSwitches`
(`src/features/index.ts`), `FeaturePageCode` (`src/features/components.ts`; the probe imported it
as `PagedFeatureCode`, a name that no longer exists). The probe also checked `savedFieldValues`'s
result keys, and held positives that must compile.

Checked against the config, 2026-12-13:
- `tsconfig.json` includes `**/*.ts` and excludes only `node_modules`, `.claude/**` and
  `.scratch/**`, so a file under `src/` is typechecked by the `tsc --noEmit` of `verify`, which
  fails on an unused `@ts-expect-error`.
- jest sets no `testMatch`, and the `jest-expo` preset none either, so jest's default applies:
  every `.ts` under a `__tests__/` folder is a test file. A type-test file there with no `test()`
  would fail jest ("Your test suite must contain at least one test") unless its location or name is
  kept out of jest (`testPathIgnorePatterns` already ignores `/__tests__/support/`).

Supposed, not checked: the architecture gates (`unusedExports`, `exportRules`, `duplication` in
`src/architecture/__tests__/`) may flag a type-test file that exports its probes; unexported
declarations avoid the question.

## Brief

**Summary:** the type refusals a spec's criterion names are held by committed type tests that
`npm run verify` checks, and the coding standards say so.

**Current behaviour:** no `@ts-expect-error` is committed. Loosening `FeatureDeclaration`, the
field types, or any type derived from the feature registry (a misspelt column or feature code
then accepted) leaves `npm run verify` green.

**Desired behaviour:**
- Committed type-test files, beside the code they hold, each line that must be refused under a
  `// @ts-expect-error`, plus positives that must compile. They are typechecked by the `tsc
  --noEmit` `verify` already runs, and jest does not collect them as test suites.
- They cover: a field declared without its storage; a column field given a links input; a
  misspelt column in `FieldValues` and in `EnteredValues`; an unknown key in `savedFieldValues`'s
  result; a wrong value of `Effort`; a code not in `SwitchableFeatureCode`, `FeatureSwitches`,
  `FeaturePageCode`, `NamedLinksPairCode`.
- `CODING_STANDARDS.md` gains a short section: a criterion of the form "tsc refuses X" is held by a
  committed `@ts-expect-error`, never by a scratch probe.

**Key interfaces:**
- `FeatureDeclaration`, the field types, `FieldValues`, `EnteredValues`, `Effort`,
  `SwitchableFeatureCode`, `FeatureSwitches`, `FeaturePageCode`, `NamedLinksPairCode`,
  `savedFieldValues`: read only, unchanged
- the `jest` config in `package.json`: whatever keeps the type tests out of jest

**Acceptance criteria:**
- [ ] Each refusal listed above sits under its own `@ts-expect-error` in a committed file under `src/`
- [ ] Removing any one of those `@ts-expect-error` lines makes `tsc --noEmit` fail on it, and loosening the type it guards (tried once by hand, then reverted) makes `tsc --noEmit` fail on the unused directive
- [ ] The positives compile with no directive
- [ ] `npx jest` does not collect the type-test files, and its suite count is unchanged
- [ ] `CODING_STANDARDS.md` has the section on "tsc refuses X" criteria
- [ ] `npm run verify` green

**Out of scope:**
- Changing any of the types under test
- A type-test library (`tsd`, `expect-type`): plain `@ts-expect-error` under `tsc` suffices
