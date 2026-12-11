---
status: open
blocked_by: [02]
---
# 03: a feature's components live in its folder, and its page is shown by one route

**What to build:** People's page (today's route body) and its name changes move into People's folder; People's folder gains a components file holding its page, and a components list assembles the folders' components files. One generic settings route, addressed by the feature's code so People's page keeps its address, shows the page the components list holds for that code and hands it its feature as props; its title is declared once in the root layout as a function of the code. The People route file and its layout line go, and the page flag goes, the features with a page being those the components list holds. An unknown code, or a feature with no page, shows "This page does not exist" with the header's back. The names input, the "who was there" display, the stores and the uses registry stay shared where they are.

- [ ] A pure function resolves a code to its page and title: People gives its page and "People"; an unknown code and a feature without a page give none
- [ ] The Features page's People row opens People's page through the generic route, at the address it had
- [ ] No route file or root-layout line names a single feature's page; the page flag, its helper and its type are gone
- [ ] People's page imports neither list; it reads its name and icon from its props
- [ ] The feature list's tests still load without mocking a component, a store or the database
- [ ] The generated route types are regenerated and the type check is green with the new route
- [ ] The check-hook and name-change tests pass with only import and `jest.mock` paths updated
- [ ] Task 01's gate and the cycle gate are green; `npm run verify` is green
