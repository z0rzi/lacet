---
date: 2026-12-14
closes: [T-159]
---
# An activity carries tags, picked from chips

From T-159 (owner, 2026-12-07 and 2026-12-08), cut from T-132. The test seams were agreed with the
owner on 2026-12-14. Terms are the glossary's: **Feature**, **Field**, **Section**, **Card**,
**Companion**, **Sport**. The names to tap are **chips**, never pills. ADR 0005 holds: a sport is
settings, never a branch.

Built on card-sections, now on `master`: the tags of an activity show as a section of its card.

## Problem Statement

The walker has no way to mark an outing as one of a kind of their own: "with the dog", "sunrise",
"training", "snowshoes". The sport, the effort and the weather are the app's lists, and the
description is free text nobody can pick from. Two outings of the same kind share nothing the app
knows.

## Solution

A **Tags** feature, off at the start. Once it is on, the save form asks "Tags" as wrapping chips, the
tags used most within reach and a "+" chip to add one in place, exactly as it asks who was there. The
saved activity's card lists its tags under their own label. On the Features page, the Tags row opens
the page of the walker's tags, each with how many activities carry it, where a tag is renamed (merged
when the new name is another tag's) or deleted.

Turning Tags off hides the chips and the card's section. The stored tags are kept and come back with
it.

## User Stories

1. As a walker, I want to turn Tags on in the Features page, so that I can mark my outings in my own words.
2. As a walker who does not care for tags, I want Tags off at the start, so that the save form stays short.
3. As a walker with Tags on, I want the save form to ask tags as chips, so that tagging an outing takes one tap per tag.
4. As a walker, I want the 3 tags I used last at the front, so that a series of similar outings is tagged at once.
5. As a walker, I want then the tags I used most over the last 60 days, so that my usual ones stay near.
6. As a walker with many tags, I want at most ten chips, so that the form stays short.
7. As a walker, I want a tag I have not used for months still offered while there is room, so that I do not type it again.
8. As a walker, I want a tag I selected to stay shown even outside the ten, so that I always see what I picked.
9. As a walker, I want a tap on a selected tag to unselect it, so that a wrong tap is undone with another.
10. As a walker, I want a "+" chip after the tags, so that I can add one not yet known.
11. As a walker, I want "+" to become a text box in place, with my tags starting with what I type suggested under it, so that I do not create the same tag twice.
12. As a walker, I want Enter to add the tag already selected, so that adding and picking is one gesture.
13. As a walker typing a tag I have in another case, I want the one I have selected, so that "Snow" and "snow" stay one tag.
14. As a walker, I want a tag I just created among the first three chips on my next save, so that I can pick it again at once.
15. As a walker who discards the activity, I want the tags I added there not kept, so that a discarded outing leaves nothing behind.
16. As a walker with People and Tags both on, I want each to keep its own names and its own "+", so that a tag never lands among my companions.
17. As a walker, I want a tag and a companion of the same name to be two things, so that renaming one never changes the other.
18. As a walker, I want to save with no tag, so that tagging is never a chore.
19. As a walker, I want the activity's card to list its tags under their own label, so that they are not read as part of the description or of who was there.
20. As a walker, I want an activity with no tag to show no tags block and no gap, so that nothing empty takes room.
21. As a walker scanning a list, I want "with Ana, Ben" to name people only, so that a tag is never read as company.
22. As a walker who turns Tags off, I want the chips and the card's block gone, so that a feature I do not use takes no room.
23. As a walker who turns Tags on again, I want the tags I recorded shown again, so that the switch is safe to try.
24. As a walker, I want the Tags row in Features to open the list of my tags while its switch still works, so that I manage them where the feature lives.
25. As a walker, I want each tag shown with the number of activities it is on, so that I know what I change before renaming or deleting.
26. As a walker, I want to rename a tag, so that a typo is fixed on every activity at once.
27. As a walker who renames "snow" to "Snow", I want the same tag with the new spelling, so that fixing a capital merges and deletes nothing.
28. As a walker who renames a tag to another tag's name, I want to be asked to merge them, so that two tags for one thing become one.
29. As a walker who merges two tags, I want every activity that had either to carry the one left, once, so that the counts stay right.
30. As a walker, I want to delete a tag after being told how many activities it leaves, so that I know what I remove.
31. As a walker who deletes a tag, I want its activities kept, so that cleaning my tags never costs an outing.
32. As a walker who deletes an activity, I want its tags' counts to follow, so that the Tags page never lies.
33. As a walker with no tag yet, I want the form to show "+" alone and the page to say there is none yet, so that neither looks broken.
34. As a walker updating the app, I want my activities, my companions and their links untouched, so that the update costs me nothing.
35. As a walker whose save fails, I want no tag created and the form still filled, so that I can retry without duplicates.
36. As a walker whose rename, merge or delete fails, I want to be told and the list unchanged, so that I never wonder what was applied.
37. As a walker using a screen reader, I want each "+" to say what it adds, a companion or a tag, so that I can tell them apart.
38. As a walker on any sport, I want the same tags asked the same way, so that a ride is tagged like a hike.
39. As the owner reading the debug log, I want a tag's rename, merge and delete logged without the tag's name, so that a report says what happened and nothing I wrote leaves the phone.
40. As the owner, I want a device check never to create, rename, merge or delete one of my real tags, so that checks leave my data alone.
41. As an agent running a device check, I want to save a recording with `DEVCHECK` tags from the command line and have cleanup remove them, so that a check sets up tags and leaves nothing.
42. As the agent building T-134, I want tags in the field registry like every other field, so that the filter reads them with no special case.
43. As an agent adding a third kind of names, I want it to be a declaration, two tables and its entries in the lists, so that no store, page or chip is written again.
44. As an agent, I want a missing entry for a new kind of names to be a type error or a red test, so that none is forgotten.

## Implementation Decisions

### What serves companions is made to serve any pair

A **named-links pair** is a names table and its join table to activities. The link operations already
take one. Everything above them that still names companions is made to take a pair, with companions
behaving as before, then tags are the second pair. Nothing is copied.

- **The repository**: one interface (list the names with their uses, rename, merge, delete) and one
  implementation given its pair. The companions' own interface and its four methods go.
- **The store**: one factory gives a pair's store. It holds the names and whether a load has read
  them, follows the activities store's version, republishes the activities after a change, and logs.
  The stores are held in one record keyed by pair code, typed so that a pair without its store does
  not compile. The uses registry, the launch loader and the check hooks read that record.
- **The logged changes** (rename, merge, delete) take the pair the same way.
- **The page**: what the People page wires (the pair's names, their counts, its three changes) moves
  to one shared component that takes the feature, the pair and the empty message. Each feature's page
  is that component with its own values.
- **The card's block**: the component that lists names under a label and an icon is already neutral
  in what it takes. It gets a neutral name. Reading the field's names from the card's subject, and
  drawing nothing when there is none, is shared: each feature's section gives its field and its icon.
- **What one name is called**: the links field declares it, one and several ("companion",
  "companions"; "tag", "tags"). The page's titles and toasts, the "+" chip's and its box's labels, and
  the log lines all read it there. The companions' texts and log lines keep their wording.

### The save form with two names fields

- The "+" chip and its box are labelled for what they add: "Add a companion" and "New companion",
  "Add a tag" and "New tag". They read "Add a name" and "New name" today, which would name two controls
  alike on one form, for a screen reader and for a device check's tap.
- Each field's selection, its suggestions and its open box are its own. Opening one closes the other,
  as leaving the box for another field already does.

### The row's line is the People field's, not every names field's

What an activity shows gives a "with Ana, Ben +2" line for any names field: a second one would
overwrite it and read "with sunrise". The display of a names field therefore declares the word that
opens its line on a row, or none. People's is "with". **Tags have none**: T-159 asks for the card
alone, and a row stays short. The line for People does not change.

### The Tags feature

- One more entry in the feature list, after People, so the save form asks it last: code `tags`, name
  "Tags", a tag icon, a line saying it records words of your own when you save, a switch, **off at the
  start**.
- One links field, code `tags`, label "Tags", on the pair `tags`, asked as names, shown as names with
  no line on a row.
- One section, code `tags`, which needs a saved activity and cannot be a head. In the activity card's
  layout it comes after who was there and before the linked activities. The trail and recording cards
  do not have it.
- A page, titled "Tags", opened from the feature's row. Empty: "No tags yet. Add tags when you save an
  activity." It opens with Tags on or off.

### Storage

- The next migration adds two tables and their three indexes and touches no other table: `tags` (an
  id, the name as typed and trimmed, its matching key, unique) and `activity_tags` (the activity, the
  tag, unique together, indexed by tag, no id of its own). They are the companions' tables under other
  names.
- **One function in the schema declares a names table, and one its join table**; both pairs are made
  by them. Checked on 2026-12-14 in scratch with the project's drizzle-kit and tsc: the generated SQL of
  the companions' two tables is the one they have, and the link operations' queries type-check on
  either pair with no cast.
- No foreign keys, as in the rest of the schema. Every delete removes its links in its transaction.
- A tag and a companion of the same name are rows of two tables and never meet.
- The persisted switches gain nothing: a feature absent from them takes its default, so Tags is off
  after the update.

### Saving, reading, deleting

No new rule. The save, the read and the delete of an activity already go over every links field of the
registry, inside the activity's own transaction, so tags join by being declared. Reading the
activities costs one more query, as each links field does.

### The check hooks and the device-check toolkit

- The save hook takes an optional list of tags beside its people, each refused unless it is
  `DEVCHECK `-named. The toolkit's `record save` gains a repeatable `--tag <name>`.
- Cleanup deletes every `DEVCHECK` tag after the activities, trails and companions, through the same
  delete as the Tags page. The save waits for every pair's names to reload, so cleanup reads what it
  saved. A hook sent while the tags are loading is told so, as for the companions.
- **The toolkit refuses to confirm** the "Delete tag", "Merge tag" and "Rename tag" dialogs when a
  name they quote, or the name typed, is not `DEVCHECK `-named. Its table is written per kind of name,
  and a test holds it to the kinds the app declares, so a third pair cannot be left unguarded.
- The device-check skill names tags where it names companions: the command table, the write rules,
  clean-up and the privacy rules. A tag is something the owner wrote: it stays out of reports.

### Documentation

- The glossary gains **Tag**: a word of the walker's own given to an activity on the save form, as
  opposed to a companion, who is someone. It notes that the plate beside a pin on the map is not one.
- The features doc: the row for a feature stored as names says what a pair now takes, the shared parts
  lose their companions' names, Tags joins the tables of computations, sections and layouts.
- The debug-log doc: the same lines for tags as for companions.

## Testing Decisions

A good test states what the walker or the next agent relies on, through a module's public functions or
a component's rendered texts and accessibility labels. **No new seam** (agreed with the owner,
2026-12-14): the suites that hold companions run once per pair.

- **The repository on a real SQLite, and the migrations** (existing). The companions' suite, run for
  each pair: listing, renaming, a case-only rename, a taken name, merging, a merge that fails, deleting.
  And what only two pairs can show: one save with people and tags stores each in its own tables; the
  same name in both stays two rows; a rename, merge or delete in one leaves the other as it was;
  deleting the activity removes both kinds of links. The replay keeps the existing rows, companions and
  links included, and the new tables have their columns and indexes.
- **The store and its logged changes** (existing), for each pair: the load, the reload on the activities'
  version, a failed load keeping the list, each change republishing and logging ids and counts with no
  name. The companions' expected lines are today's, word for word.
- **The feature list and the field registry** (existing). Tags is off at the start, has a switch and a
  page; its field is asked while it is on; off, the save gives no tags; a row's line names people and
  never a tag, with either or both present.
- **The save form, rendered** (existing). With Tags on: the chips and "Add a tag"; a tap selects; a new
  tag is added selected; a known one in another case selects the known chip. With People on too: each
  "+" adds to its own field, and the save gives both. With Tags off: no chip.
- **The chips' ordering** (existing, pure, unchanged). Tags call the function the companions call, so its
  tests are theirs. One case through the form shows a tag used on the last activity among the first
  three.
- **The card** (existing, from card-sections). The resolver gives tags after who was there on an
  activity, none with Tags off, none on the two other cards. Rendered, the card lists the tags under
  their label, and nothing for an activity with none.
- **The page of names, rendered** (existing). The Tags page lists the tags with their counts; a rename
  answered "taken" asks "Merge tag"; a delete asks "Delete tag" with the count; empty, its message. The
  Tags row has its switch and "Open Tags".
- **The check hooks, the toolkit and its guard** (existing). `DEVCHECK` tags saved, any other refused;
  cleanup deletes them last; `--tag` repeats; each of the three dialogs refused for a real tag.

`npm run verify` is green, with no new entry in the duplication gate's exemptions.

**On the phone**, once, in the final check: the update on the owner's data, tags saved by the toolkit on
the card, the switch, the page's rename, merge and delete on `DEVCHECK` tags, the form with both fields.

**Checks only the user can do**: whether the save form still reads well with People and Tags both on,
and whether adding a tag with "+" feels right with the phone's keyboard.

## Existing shape

- **People is the closest feature, and the same shape**: a links field, its chips, its section, its page.
  T-158 built it with tags as the known second user.
- **Reused as they are**: the chips, their ordering, the matching key, what a typed name means, the page
  of names with its rename sheet and its menu, the link operations, the form's names input.
- **Extracted here, at the second instance**: the repository, the store, the logged changes, the page's
  wiring, the card's block and the two tables' declarations. All are companion-only today, and a copy
  with the identifiers renamed would pass the duplication gate, so this is decided here.
- **Not shared**: each feature's declaration and its one-line page and section, which hold only what
  differs.

## Failure modes

| Mode | Visible outcome | Recovery |
|---|---|---|
| The save fails | Neither the activity, its links nor a new tag is stored; today's alert, the form still filled | Save again |
| The same tag typed in two cases in one save | One tag, one link | None needed |
| A blank tag typed | Nothing happens | None needed |
| "+" left without Enter | The box turns back into "+", its text dropped, as for companions | Open it again |
| A rename, merge or delete fails | A toast says so, the list is as before, an `error` line with ids and the error's class | Try again |
| A rename onto a tag the list does not know (a stale list) | Decided in the transaction: it asks to merge | Merge or cancel |
| Cancel on the merge or delete question | Nothing changes | None needed |
| The tags fail to load | The form shows "+" and what is selected, the page its last list or its empty message, one `warn` line | The next change to the activities, or the next launch |
| The companions load and the tags do not, or the reverse | Each field shows what it has | The same |
| Tags off | No chips, no section; the stored links untouched; the page still opens | Turn it on |
| The migration fails or the app dies during it | The existing migration-failure screen, the database as it was | Retried at the next launch |
| The tags section throws while rendering | Its place empty, the rest of the card works, one `warn` line (card-sections) | Show the activity again |
| The chips or the page throw while rendering | The root error boundary, as for companions | Try again |

Offline and permission denied: none. The work reads no network and asks for no permission.

## Out of Scope

- Filtering by tag: T-134.
- Tags on a trail.
- Tags on an activity's row in a list.
- Editing a saved activity's tags: T-15.
- A colour or an icon per tag.
- The label of each row's ⋮ button on a page of names: T-180, which fixes both pages at once.
- A write reported as failed when only the reload after it failed: T-171.
- Renaming a tag or a companion by a long-press on its chip on the save form: T-196, which waits for
  this work.

## Further Notes

- **Decided in this spec, for the owner to overrule**: no tags on a list row; Tags asked last on the
  form and shown after who was there on the card; the "+" labels naming a companion or a tag.
- **T-171 touches the same store**. If it lands first, its fix moves into the factory; if it lands after,
  it fixes one store instead of two.
- **T-179 and this work both add an argument to the save hook** and an option to `record save`. Neither
  waits on the other.
- Rejected: one names table with a kind column. It was ruled out for companions, and the pair already
  gives the reuse.
