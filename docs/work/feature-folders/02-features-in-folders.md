---
status: open
blocked_by: [01]
---
# 02: every feature is a declaration in its own folder, the registry generic

**What to build:** one folder per feature, named by its code, for the eight features, each holding its declaration: identity, switch, starts on, its fields built from their storage and presentation together, its labels and colours. Effort's codes, labels and colours move into effort's folder. The shared types (the declaration shape, the feature icon, the switches) move to a leaf module that imports no list, and the shared names page and "who was there" display import the icon type from it. The feature list assembles the declarations; the field registry's functions keep their names and behaviour and read the fields as the feature list's fields, flattened in its order. The hand-written storage list, the presentation list and the field-outputs list go. Each declaration is typed with `satisfies`. Nothing the walker sees changes; the People page and its route are untouched here.

- [ ] Each of the eight features has a folder named by its code holding its declaration
- [ ] No hand-written storage list, presentation list or field-outputs list remains; effort's codes and field definition exist only in effort's folder
- [ ] A field declared without its storage, or a column field given a links input, is refused by tsc
- [ ] The derived types (field values by column and links code, enum codes, switchable codes) are as precise as before: a misspelt column or code in a consumer is a tsc error
- [ ] The save form asks effort, the description, then people, as before
- [ ] The registry tests pass, moved; only the assertions that read the field outputs, the field's feature back-reference and the outputs tie are rewritten, to the same behaviour
- [ ] The tests of the feature list, the fields and the preferences store load without mocking a component, a store or the database
- [ ] The repository, mapping, migration replay, registry-to-schema, check-hook and device-check tool tests pass with only import and `jest.mock` paths updated
- [ ] Task 01's gate and the cycle gate are green; the unused-exports entries follow the moved files
- [ ] No `any`, `as any` or `@ts-ignore` added; the existing casts keep their one-line reason
- [ ] `npm run verify` is green
