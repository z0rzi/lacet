---
status: open
blocked_by: [03]
---
# 04: the architecture docs say how a feature is built and added

**What to build:** a short architecture doc on features beside the other architecture docs: the folder per feature and what goes in it, the two lists and who reads which, why storage is a file apart and the gate that holds it, the page route, what stays shared, and a worked example of adding Weather step by step (its folder, its two list lines, its column in the schema, the generated migration, the tests that go red when a step is skipped). The docs that describe the old registry files are brought to the new shape.

- [ ] The doc exists and names every file a new feature adds or touches, in order
- [ ] The worked example's steps match the code as Task 03 left it: each named file, list and function exists
- [ ] No doc or comment in the repo still points to the presentation list, the field outputs or the page flag
- [ ] AGENTS.md or the seams doc links to the new doc where features are mentioned
