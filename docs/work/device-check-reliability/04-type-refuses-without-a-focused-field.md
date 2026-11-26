---
status: open
blocked_by: [01]
---
# 04: `type` refuses unless an editable field has focus

Closes T-129. Spec: Implementation Decisions, "`type`".

**What to build:** before sending any key, `devcheck type` reads the screen once, after the
foreground guard. It types as today when the focused node is an editable field (class
`android.widget.EditText`). It fails with `nothing has focus: tap a field first` when nothing has
focus. It fails naming the node, by its label or else its class, when the focused node is not
editable. Either way it sends no key, and in a `do` list the refusal ends the list. The
untypable-character refusal still comes first, before any read. The parsed screen node carries
its `focused` state, and whether a node is editable is a predicate beside `labelsOf`.

- [ ] Test-first: with no node focused, the decision refuses, says that nothing has focus, and no key is sent
- [ ] With a focused node that is not editable (a button), it refuses naming it, and no key is sent
- [ ] With a focused `EditText`, the text is sent as today
- [ ] In a `do` list, a refused `type` ends the list, with the steps after it not run
- [ ] The skill's command table and its `type` guidance describe the refusal
- [ ] `npm run verify` green
