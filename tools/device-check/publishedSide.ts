import { HOOK_FOLDER, installTimeCommand, installTimeIn } from './phoneState'

// The data the app runs on: the owner's, or the check copy.
export type Side = 'owner' | 'copy'

// What the app publishes of itself, read without waking it.
export interface PublishedSide {
  side: Side
  // When the app went to that side, on the phone's clock, which tells one check copy from another; null when
  // the app tells of no such time.
  since: number | null
  // A recording is live on that side, paused included; null when the app could not tell.
  recording: boolean | null
  // When the owner last took the phone back, on the phone's clock, and for how long by that clock, in
  // milliseconds; null when the app tells of no such time.
  ownerTookBack: { at: number; ago: number } | null
}

// Where the app writes it (its `publishSide()`).
export const SIDE_FILE = `${HOOK_FOLDER}/side.json`

const NOTHING_PUBLISHED = 'nothing published'

// A shell command, run on the phone, printing the published side between the time it was written, the
// phone's own time, and the time the app was last installed. The install is read last: one that comes meanwhile counts.
export const readSideCommand = [
  `if [ -e '${SIDE_FILE}' ]`,
  `then echo "written=$(date -r '${SIDE_FILE}' '+%Y-%m-%d %H:%M:%S')"`,
  'echo "now=$(date +%s)"',
  `cat '${SIDE_FILE}'`,
  'echo',
  `echo "installed=$(${installTimeCommand})"`,
  `else echo '${NOTHING_PUBLISHED}'`,
  'fi',
].join('; ')

const NOT_SENT = 'On Foot is not on the copy'
const CUT_SHORT = 'On Foot left the copy'

// A shell command, run on the phone, that runs `parts` in order, each only while the app publishes that
// it is on the copy. `whenLeft` runs when a part after the first finds it gone: the app is not looked at
// after the last one. It ends as the last one run does; `outcomeOnCopy` tells from what it prints how far
// it went.
export function onlyOnCopy(parts: string[], whenLeft = 'true'): string {
  const sent = parts.map((part) => `{ ${part}; } || return`)
  return [
    `on_copy() { case "$(cat '${SIDE_FILE}' 2>/dev/null)" in *'"side":"copy"'*) true ;; *) false ;; esac; }`,
    `cut_short() { { ${whenLeft}; } && echo '${CUT_SHORT}'; }`,
    `send() { on_copy || { echo '${NOT_SENT}'; return; }; ${sent.join('; on_copy || { cut_short; return; }; ')}; }`,
    'send',
  ].join('; ')
}

// What became of the parts, from what that command printed.
export const outcomeOnCopy = (output: string): 'sent' | 'not sent' | 'cut short' =>
  output.includes(CUT_SHORT) ? 'cut short' : output.includes(NOT_SENT) ? 'not sent' : 'sent'

const PRINTED = /^written=(.*)\nnow=(.*)\n([\s\S]*)\ninstalled=([\s\S]*)$/
const TIME = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/

const CLOCK_GRAIN_MS = 1_000

// A time still to come was given by a clock set right since: how long ago it was is not known.
function ownerTookBack(at: unknown, now: number): PublishedSide['ownerTookBack'] {
  if (typeof at !== 'number' || at - now >= CLOCK_GRAIN_MS) return null
  return { at, ago: Math.max(0, now - at) }
}

function sideIn(text: string, now: number): PublishedSide | null {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  const { side, since, recording, ownerTookBackAt } = (value ?? {}) as Record<string, unknown>
  if (side !== 'owner' && side !== 'copy') return null
  return { side, since: typeof since === 'number' ? since : null, recording: typeof recording === 'boolean' ? recording : null, ownerTookBack: ownerTookBack(ownerTookBackAt, now) }
}

// What the command printed: null when the installed build published nothing, as one that knows no check
// copies, even over a side a build before it left; or why it cannot be read, as for a text empty or cut,
// read while the app writes it. The times are the phone's, to the second: within the same second the
// side counts as the build's before.
export function publishedSideIn(output: string): PublishedSide | null | { unreadable: string } {
  if (output.trim() === NOTHING_PUBLISHED) return null
  const [, written = '', now = '', text = '', install = ''] = PRINTED.exec(output) ?? []
  const published = sideIn(text, Number(now) * 1000)
  if (published === null) return { unreadable: 'the side it publishes is cut' }
  if (!TIME.test(written)) return { unreadable: 'the phone does not say when the side was published' }
  if (!/^\d+$/.test(now)) return { unreadable: 'the phone does not say what time it is' }
  const installed = installTimeIn(install)
  if (installed === null) return { unreadable: 'the phone does not say when On Foot was installed' }
  return written > installed ? published : null
}
