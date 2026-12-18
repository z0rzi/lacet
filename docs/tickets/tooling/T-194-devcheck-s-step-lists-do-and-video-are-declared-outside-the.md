---
category: refactor
size:
triage: needs-triage
priority:
origin: agent
filed: 2026-12-18
blocked_by: []
---
# T-194: devcheck's step lists, do and video, are declared outside the command registry, each by hand

From the code review of T-193 (`113cbd9`, 2026-12-18), two judgement calls left out of that fix.

**Two list commands, each wired by hand.** `do` and `video` both run a list of steps, and neither is
an entry of `REGISTRY` in `tools/device-check/commandLine.ts`. Each one is spelled out in four places:
the if-chain of `main` in `tools/device-check/cli.ts`, `REFUSED` (why a step list refuses it), `USAGE`
(`[...REGISTRY, DO, VIDEO]`), and a parse of its own (`parseSteps` in `steps.ts` for `do`,
`parseVideo` in `commandLine.ts` for `video`). A third such command would add a fifth copy of the
same wiring. The reviewer's suggestion: one small table of list commands that `cli.ts`, `REFUSED` and
`USAGE` all read.

**`commandLine.ts` keeps growing.** At 739 lines it holds the registry, the usage text, the option
parsing and now `video`'s parse, so it changes for several unrelated reasons.

Supposed, not checked: `parseVideo` lives in `commandLine.ts` rather than beside `parseSteps`,
because `steps.ts` imports `commandLine.ts` and the reverse import would be circular. Any table
of list commands has to settle where it lives so that cycle doesn't return.

Neighbour: T-187 would wrap every command that `cli.ts` runs in a phone lock.
