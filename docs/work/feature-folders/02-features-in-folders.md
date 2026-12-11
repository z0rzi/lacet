---
status: open
blocked_by: [01]
---
# 02: every feature's declaration, storage and labels live in its own folder

**What to build:** one folder per feature, named by its code, for the eight features. Each holds the feature's declaration (name, icon, description, switch, starts on, its fields with how each is asked and shown, its labels and colours) and, when it stores something, its storage in a file of its own with no UI. Effort's codes, labels and colours move into effort's folder. Two lists assemble the folders: the storage list, which the registry's storage functions read and the data layer reaches, and the feature list, for the screens. The registry's functions keep their names and behaviour and hold no per-feature entry; the separate presentation list and the features' field outputs go, a feature's fields being declared in it. The types derived today stay as precise. Nothing the walker sees changes.

- [ ] Each of the eight features has a folder named by its code, and no codes, labels, colours, storage, input or display of one feature are declared outside it
- [ ] The feature list and the storage list are the only places that list the features
- [ ] No file of a feature folder imports the feature list (the cycle gate is green)
- [ ] The data layer reaches the features only through the storage list, and Task 01's gate is green
- [ ] The registry tests pass, moved, with every assertion kept but the one tying a feature's outputs to the registry
- [ ] The registry-to-schema test, the migration replay test, the repository, mapping and check-hook tests pass unchanged
- [ ] The import rule on the data layer and the unused-exports entries follow the moved files
- [ ] A column field paired with a links input, or the reverse, is refused by tsc, as today
- [ ] No `any`, `as any` or `@ts-ignore` added; the existing casts keep their one-line reason
- [ ] `npm run verify` is green
