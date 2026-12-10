---
category: enhancement
size:
triage: needs-grilling
priority: next
origin: owner
filed: 2026-10-26
blocked_by: [T-144]
---
# T-31: estimated time on trails

Owner idea: the trail card gives the walking time the trail would take, from the trail's profile and
the personal factor of the owner's past hikes (the estimator the hiking-ux ahead line uses, D84+).

Owner idea (2026-11-09): tell the walker during a hike whether they are faster or slower than usual,
by comparing the hike's personal factor with the one from their past hikes.

**Note, 2026-11-28** (scan for T-132). T-132 (features) makes the trail card's details a list of sections; walking time on a trail would be one, not a fixed line.

**Note, 2026-12-02** (grilling of T-131). No longer a parked idea (owner: "it's nice to have a time on the trail, so I can think: this trail is a 3h outing"). A trail gains an intended sport with T-131, which says whose speed the card's time is: the owner's Personal factor for that sport. A ride has no moving time until T-144. The term is now Moving time.

**Triage, 2026-12-10.** T-144 (rewritten 2026-12-10) settles two open decisions below: the Personal curve is read outside a recording, so the card can read it; a sport with no curve shows no moving time, and one with fewer than 3 qualifying outings shows a Rough time (`~2 h 10`). The idea of telling the walker they are faster or slower than usual reads T-144's Form. Personal factor is now Personal curve. T-132's sections are now T-160 and T-161.

## Open decisions

- Settled (owner, 2026-12-02): the trail's card gives the moving time of the whole trail, for the trail's intended sport.
- Settled by T-144 (2026-12-10): the card reads the Personal curve outside a recording; a sport with no curve shows no time, one still learning shows a Rough time.
- Where it shows: the card's details, the pill, the list row: *fine for grilling*
- Whether it waits for T-160's sections or is a fixed line first: *fine for grilling*
- The second idea, telling the walker during an outing whether they are faster or slower than usual: kept here, or its own Ticket: *fine for grilling*
