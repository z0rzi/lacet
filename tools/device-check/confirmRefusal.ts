import { isDevcheckName } from './devcheckData'
import { sameBounds } from './settled'
import { isEditable, labelsOf, type Bounds, type UiNode } from './uiDump'

// What one name of each links field of the app is called (src/features/*, a field's `noun`); the
// cross-check test holds the two together, so no kind of name goes unguarded.
export const NAME_NOUNS = ['companion', 'tag']

// The app's confirmations of a write to a named item, as a dump shows them: the title, each item
// named between double quotes, and the button that confirms it. The Alerts of useDeleteTrail,
// useDeleteActivity and the pages of names, whose button Material may capitalise; and a page's
// rename sheet, whose text box holds the new name.
const CONFIRMATIONS = [
  { title: 'Delete trail', confirm: 'delete', typed: false },
  { title: 'Delete activity', confirm: 'delete', typed: false },
  ...NAME_NOUNS.flatMap((noun) => [
    { title: `Delete ${noun}`, confirm: 'delete', typed: false },
    { title: `Merge ${noun}`, confirm: 'merge', typed: false },
    { title: `Rename ${noun}`, confirm: 'rename', typed: true },
  ]),
]

const labelled = (node: UiNode, word: string) => labelsOf(node).some((label) => label.toLowerCase() === word)

// Why a tap at `target` would confirm a write to an item that is not a check's; null for any other
// tap. Every item the confirmation quotes must be a check's (a merge quotes both), and so must the
// name a rename gives.
export function confirmRefusal(nodes: UiNode[], target: Bounds): string | null {
  const shown = CONFIRMATIONS.find((c) => nodes.some((n) => n.text === c.title))
  if (!shown || !nodes.some((n) => sameBounds(n.bounds, target) && labelled(n, shown.confirm))) return null
  const done = `only DEVCHECK items are ${shown.confirm}d`
  const named = nodes.flatMap((n) => [...n.text.matchAll(/"([^"]*)"/g)].map((match) => match[1]))
  if (named.length === 0) return `refused: the dialog names no item; ${done}`
  const theirs = named.find((name) => !isDevcheckName(name))
  if (theirs !== undefined) return `refused: the dialog ${shown.confirm}s "${theirs}", not a DEVCHECK item; ${done}`
  const typed = shown.typed ? nodes.filter(isEditable).map((n) => n.text) : []
  const given = typed.find((name) => !isDevcheckName(name))
  return given === undefined ? null : `refused: the new name "${given}" is not a DEVCHECK name; ${done}`
}
