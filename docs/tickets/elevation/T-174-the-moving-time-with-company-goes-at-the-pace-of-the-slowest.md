---
category: enhancement
size: M
triage: ready-to-implement
priority: later
origin: owner
filed: 2026-12-10
from: T-144
blocked_by: [T-144]
---
# T-174: the moving time with company goes at the pace of the slowest, from each companion's own factor

Split from T-144 in its grilling (2026-12-10). The owner often walks with people slower than them.
T-144's curve already keeps a slow group outing from pulling the owner's own curve down; this
Ticket makes the estimate itself follow the company, before the start and over the first 2 km,
where the Form has not caught up yet.

The reservation stands (brainstorm of T-131): the part earns its place only if the company is
filled in reliably, hence `later`.

## Landed

Brainstorm of T-131, on the owner's word:

- Each companion has one **Companion factor**, measured against the formula, never against the
  owner, so the owner getting faster moves nobody else.
- A group goes at the pace of its slowest member. Everyone present on an outing was at least as
  fast as that outing: a companion's factor is the typical pace of their better recent outings. No
  outing has to be attributed to whoever set the pace.
- A large group is one companion ("Hiking club"), with its own factor like a person.
- The user is never asked whether an outing counts: filling in the company is the whole mechanism.

Grilling of T-144, 2026-12-10, on the owner's word:

- Company is picked on the start sheet, chips under the sports, starting empty; the save form
  shows it filled in and editable. Hidden when the People feature is off.
- Company can be changed during the recording: the title line's pencil opens the sport sheet in
  its edit form, which carries the chips too.

Agent's calls the owner accepted:

- With company, each stretch of about 150 m takes the slowest of the owner (their Personal curve)
  and each companion (the formula times their factor).
- A companion's time is rough until they have set the pace once: they were the only companion on
  an outing that went slower than the owner's curve predicted. Before that their factor is only a
  floor.

Agent's calls, logged:

- A companion's factor is measured against Tobler for every sport; the starting factor is only
  the owner's prior.
- The window and the better outings are T-144's: last 6 months, at most 20, the last 5 when fewer;
  the faster half.
- A rename or merge of a companion needs nothing: the factors are derived from the links each
  time.
- The company is kept with the recording session, so it survives a relaunch and fills the save
  form.
- The Form is not reset when the company changes mid-outing.
- In the sport sheet's edit form, a chip tap applies at once; a sport tap still closes the sheet.
- The trail card (T-31) shows the owner's own time: no company is known there.

## Dropped

- A companion's factor relative to the owner: the owner's progress would move it.
- Speed per slope per company: almost every cell empty.

## Brief

**Summary:** the walker picks who is coming on the start sheet, and the moving time goes at the
pace of the slowest of them, from each companion's Companion factor.

**Current behaviour:** companions are picked on the save form only. The moving time is the
walker's own (T-144's Personal curve and Form), whoever is there.

**Desired behaviour:**

- The start sheet shows the companion chips under the sports, empty, when the People feature is
  on. The chips picked are kept with the recording session (they survive a relaunch) and fill the
  save form, where they stay editable.
- During a recording, the title line's pencil opens the sport sheet in its edit form with the
  chips; a chip tap changes the company at once, a sport tap changes the sport and closes the
  sheet. A failed write leaves the old company shown and says so, as a failed sport change does.
- A companion's factor: the outings they were on, in T-144's window, the faster half, each
  outing's whole factor against Tobler, pooled. It is a floor until they have set the pace once
  (the only companion on an outing slower than the walker's curve predicted).
- With company, each stretch's time is the slowest of the walker's (curve times Form) and each
  companion's (Tobler times their factor). A companion with no outing yet adds nothing.
- A moving time that rests on a companion whose factor is still a floor is a Rough time (`~`).
- A renamed, merged or deleted companion changes the factors without a relaunch.

**Where it lives:** the companion factors and the slowest-of rule are computation, in the elevation
module beside T-144's curve, reading the companions as data from the data layer. Nothing goes in
the People feature's folder, and the estimate never asks whether People is on: with no company
picked, the estimate is the walker's own.

**Key interfaces:**
- The start sheet and the sport sheet's edit form: gain the companion chips the save form uses.
- `RecordingSession`: carries the company.
- T-144's curve reader: gains the companion factors and the slowest-of rule.

**Acceptance criteria:**
- [ ] The start sheet shows the chips, empty, only with People on
- [ ] The company picked at the start survives a relaunch and fills the save form
- [ ] The edit form's chips change the company during a recording; a sport tap still closes it
- [ ] A companion's factor comes from their outings, the faster half, against Tobler
- [ ] With a companion slower than the walker, the estimate follows the companion's factor
- [ ] With a companion faster than the walker, the estimate is the walker's own
- [ ] A companion who never set the pace makes the time read `~…`
- [ ] A merge of two companions yields the factor of their outings together
- [ ] **User:** on an outing with a slower companion picked at the start, the time left at the
      start is close to the time the outing takes

**Out of scope:**
- The trail card's time with company (T-31 shows the walker's own).
- Learning per slope band for a companion.
