---
status: open
blocked_by: []
---
# 01: the data layer's gate, on the headless gate's walk

**What to build:** the headless gate's reachability walk over runtime imports and its definition of a UI module are extracted so two gates share them. On them, a new gate: following runtime imports from every file of the data layer, each module reached is in the data layer or under an allow-list of directories, each entry with its reason (the feature declarations, the field registry, the sport module), and none reached is a UI module, a store or a feature's components file. The report names the data-layer file, the chain and the module that broke it. T-132's import rule on how a field is shown retires, its reason carried by the new gate. It lands green on today's tree, before anything moves.

- [ ] The headless gate's tests pass unchanged on the shared walk and predicate
- [ ] The new gate is green on the current tree
- [ ] A fixture whose declaration imports a component makes it red, naming the chain
- [ ] A fixture whose data-layer file reaches a component through two hops makes it red, naming both hops
- [ ] A fixture reaching a directory outside the allow-list makes it red, naming the directory
- [ ] A whole `import type` of a UI module keeps it green
- [ ] The import rule on how a field is shown is gone from the import rules and their tests
- [ ] `npm run verify` is green
