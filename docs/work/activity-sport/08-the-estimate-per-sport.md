---
status: open
blocked_by: [05]
---
# 08: the Personal factor is per sport, and a ride shows no moving time

Spec: Implementation Decisions, "The estimate"; Rulings revised, the walking-time-ahead spec;
Failure modes, the three estimate rows.

**What to build:** the activities the Personal factor reads are the 5 most recent of 2 km or more
of the session's sport. When none qualifies, and when the read fails, the history factor is the
sport's starting factor where it is 1 today. The factor's fast limit allows 20 km/h on the flat;
the slow limit stands. The history is read again when the session's sport changes, as when a
segment begins. For a sport with no starting factor the ahead lines carry distances and heights
and no time: "Trail end in 3.2 km", "Next climb in 1.2 km · 80 m to climb", "Climbing · 80 m to the
top"; the other lines are as today. Nothing asks whether the sport is a ride: the rule is the
absence of a starting factor.

- [ ] Test-first: the history holds only activities of the sport given, the 5 most recent of 2 km or more
- [ ] With no qualifying track the factor is the sport's starting factor, for each of the four on-foot sports
- [ ] A failed history read gives the starting factor and the `warn` line of today
- [ ] A factor faster than the old limit is kept, and one faster than 20 km/h on the flat is clamped there
- [ ] A change of the session's sport reads the history again, and a read that resolves after a further change is dropped
- [ ] The ahead lines of a sport with no starting factor hold no time, in each of the three wordings
- [ ] `npm run verify` green
