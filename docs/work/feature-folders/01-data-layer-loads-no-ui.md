---
status: open
blocked_by: []
---
# 01: a gate keeps the data layer from loading any UI

**What to build:** an architecture gate that follows imports from every file of the data layer, through the resolved import graph the cycle gate uses, and goes red when it reaches a component (`.tsx`) or an import of React, React Native or an Expo UI package. The report names the data-layer file, the chain of imports and the offending one. It lands first, green on today's tree, so every later move is made under it.

- [ ] The gate is green on the current tree
- [ ] A fixture whose storage file imports a component makes it red, and the report names the chain
- [ ] A fixture whose data-layer file reaches React through two hops makes it red, naming both hops
- [ ] A type-only import of a non-UI module does not make it red
- [ ] The gate runs with the other architecture gates in `npm run verify`, which is green
