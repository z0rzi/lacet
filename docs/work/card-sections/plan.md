# Plan: card-sections

Spec: `spec.md` (closes T-160).

## Tasks

1. **01** what is under a card's title is a list of sections. Blocked by nothing.
2. **02** the elevation graph is a section, and the card's head. Blocked by 01.
3. **03** Stats and the ahead lines can be the head, and grow when the card opens. Blocked by 02.
4. **04** final check on the phone (`final_check: true`). Blocked by 01 to 03.

## Why this cut

- **A straight line, no parallel work.** The three Tasks change the same resolver and the same card.
- **01 is what makes the rest easy.** It sets the declaration, the layouts, the resolver and the error
  boundary on the part of the card that has no fixed height and does not move. The graph stays
  a special case for one Task.
- **02 moves the one head of today** into the new shape with no change of geometry: its full form is
  its fixed height. It lands with the fallback rule written, and no second head to fall back to.
- **03 is kept apart for its risk**: a head that grows touches the card's snap points and its crop, the
  part that only the phone can confirm. If it goes wrong, 01 and 02 stand on their own.
- **Between 02 and 03**, a card with Elevation off rests on its pip row. That is a correct state, not a
  broken one.
- **No device work before 04**, per the project's final-check rule. It starts on the old build, so
  "nothing changed" can fail.

## User checks

On the phone, with the new build:

- Open and close a trail's card with Elevation off (Settings → Features): the tiles grow in place with
  your finger, nothing jumps.
- Elevation on: drag sideways on the graph, the marker follows on the map; drag up from the graph, the
  card opens.
- By eye, in light and dark themes: the collapsed card with one row of tiles (a trail, Elevation off),
  with the single end line (a recording along a trail, Elevation off), and the empty graph (a recording
  just started with no trail).
