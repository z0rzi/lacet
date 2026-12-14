import { quote } from './adb'
import { isEditable, labelsOf, type UiNode } from './uiDump'

// `input text` maps each character through the virtual keyboard's key map, which holds the
// printable ASCII characters; any other character makes the whole call fail.
const TYPABLE = /^[\x20-\x7e]$/

const codePoint = (ch: string) => `U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`

function refuseUntypable(text: string): void {
  if (text.length === 0) throw new Error('nothing to type')
  for (const ch of text) {
    if (TYPABLE.test(ch)) continue
    const shown = /\p{Cc}/u.test(ch) ? codePoint(ch) : `"${ch}" (${codePoint(ch)})`
    throw new Error(`cannot type ${shown}: the phone's \`input text\` sends printable ASCII only`)
  }
}

// One `adb shell` line typing the text into the focused field. `input text` takes one argument and
// reads `%s` in it as a space, so a literal `%s` is cut between two calls.
export function typingScript(text: string): string {
  refuseUntypable(text)
  return text
    .split(/(?<=%)(?=s)/)
    .map((part) => `input text ${quote(part)}`)
    .join(' && ')
}

// Keys sent with no text field focused reach whichever control has the focus: the field that has
// it, or a refusal naming what has it instead.
export function focusedField(nodes: UiNode[]): UiNode {
  const focused = nodes.find((node) => node.focused)
  if (focused === undefined) throw new Error('nothing has focus: tap a field first')
  if (isEditable(focused)) return focused
  const [label] = labelsOf(focused)
  const named = label === undefined ? focused.className : `"${label}"`
  throw new Error(`focus is on ${named}, not a text field: tap a field first`)
}

// The `adb shell` line pressing Enter in the field read as focused in `nodes`; refused as typing is.
export function enterScript(nodes: UiNode[]): string {
  focusedField(nodes)
  return 'input keyevent KEYCODE_ENTER'
}

const repeated = (key: string, count: number) => Array<string>(count).fill(key)

// The `adb shell` line emptying the field read as focused in `nodes`, wherever its cursor or
// selection stands: as many forward deletes as it holds characters, then as many deletes. An empty
// field reads its hint as its text, and a delete with nothing left to delete does nothing.
export function clearScript(nodes: UiNode[]): string {
  const count = Math.max(1, focusedField(nodes).text.length)
  return `input keyevent ${[...repeated('KEYCODE_FORWARD_DEL', count), ...repeated('KEYCODE_DEL', count)].join(' ')}`
}
