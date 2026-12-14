import { serial, shell } from './adb'
import { settledText, settleAfter } from './look'
import { readScreen, requireForeground } from './screen'
import type { UiNode } from './uiDump'
import { clearScript, enterScript, focusedField, typingScript } from './typing'

// Sends the `adb shell` line `scriptFor` gives for the screen in front, read once before it, and
// returns that read.
async function sendFor(scriptFor: (screen: UiNode[]) => string): Promise<UiNode[]> {
  const id = await serial()
  await requireForeground()
  const { nodes } = await readScreen(id)
  await shell(scriptFor(nodes))
  return nodes
}

// Presses the back key, then waits for the screen to settle as a tap with no outcome named does.
export async function back(): Promise<string> {
  return settledText('pressed back', await settleAfter(await sendFor(() => 'input keyevent KEYCODE_BACK')))
}

// Presses Enter in the field that has the focus, then waits as `back` does; refused, with no key
// sent, when no text field has it.
export async function enter(): Promise<string> {
  return settledText('pressed Enter', await settleAfter(await sendFor(enterScript)))
}

// Closes the on-screen keyboard; the screen under it stays as it is.
export async function hideKeyboard(): Promise<void> {
  await requireForeground()
  await shell('input keyevent KEYCODE_ESCAPE')
}

// Types into the field that has the focus; refused, with no key sent, when no text field has it.
export async function typeText(text: string): Promise<string> {
  const script = typingScript(text)
  await sendFor((screen) => {
    focusedField(screen)
    return script
  })
  return `typed "${text}"`
}

// Empties the field that has the focus; refused, with no key sent, as typing is.
export async function clear(): Promise<string> {
  await sendFor(clearScript)
  return 'cleared the focused field'
}
