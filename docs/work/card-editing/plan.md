# Plan: card-editing

Spec: `spec.md` (closes T-161).

## Tasks

1. **01** a card is drawn from the layout stored for its sport. Blocked by nothing.
2. **02** the card turns into its editor. Blocked by 01.
3. **03** a section is dragged by its handle. Blocked by 02.
4. **04** a long-press on a section opens its feature's settings. Blocked by 03.
5. **05** final check on the phone (`final_check: true`). Blocked by 01 to 04.

## Why this cut

- **01 is what makes the rest easy.** Every rule of a change, and what a damaged stored layout gives, is
  settled in pure functions before there is a control to press. Nothing changes for the walker.
- **02 is a whole editor without the library.** Hide, star, reset, and move for a screen reader all work.
  If 03 goes wrong, 01 and 02 stand on their own.
- **03 is kept apart for its risk**: a new library, and a drag inside a card that is itself dragged and
  scrolled. It starts by running the library here, which the spec could only check by reading.
- **04 comes after 03** though it needs only 02: both put a gesture on the editor's rows, and the
  long-press has to leave the handle alone.
- **No device work before 05**, per the project's final-check rule. It starts on the old build, so
  "nothing changed" can fail.

## User checks

On the phone, with the new build:

- Open an activity's card and tap Edit at its end: drag two sections by their handle. The row follows the
  finger, the others make room, the card does not move.
- With a card you have not arranged, and without looking for it: was Edit easy to find?
- Long-press the graph, then scrub it and pull the card up from it: the settings open only when you meant
  it.
- By eye, in light and dark themes: the editor, its dimmed hidden sections, its full and empty stars.
