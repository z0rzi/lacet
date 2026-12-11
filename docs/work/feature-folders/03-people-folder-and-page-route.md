---
status: open
blocked_by: [02]
---
# 03: People's own code lives in its folder, and a feature's page is shown by one route

**What to build:** People's names input, its "who was there" section, its store and its name changes move into People's folder; what people and tags share (the name chips, the names page, the generic name changes, the named-link uses) stays where it is. A feature declares its page in place of the page flag, and one generic settings route shows the page of the feature its code names, titled with the feature's name. The Features page opens pages through it. The People route file and its line in the root layout go. An unknown code, or a feature with no page, shows "This page does not exist" with the header's back.

- [ ] Nothing that only People uses lives outside People's folder, the companions repository aside (database seam)
- [ ] A pure function resolves a code to its feature's page and title: People gives its page and "People"; an unknown code and a feature without a page give none
- [ ] The Features page's People row opens People's page through the generic route
- [ ] No route file or root-layout line names a feature's page
- [ ] The page-flag type and its helper are gone; the codes of the features with a page are derived from the declared pages
- [ ] The check hooks that read or write companions pass unchanged
- [ ] The cycle gate and Task 01's gate are green; `npm run verify` is green
