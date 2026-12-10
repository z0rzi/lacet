import { byNameKey, nameWithKey } from '../data/namedLinks/nameKey'
import { isNameSelected } from './selection'

// A known name with the start of each activity it was on.
interface KnownName {
  name: string
  activityStarts: readonly number[]
}

const SHOWN = 10
const RECENT = 3
const WINDOW_MS = 60 * 86_400_000

interface Ranked {
  name: string
  // 0 for a name on no activity.
  lastUse: number
  usesInWindow: number
}

function rank({ name, activityStarts }: KnownName, now: number): Ranked {
  return {
    name,
    lastUse: Math.max(0, ...activityStarts),
    usesInWindow: activityStarts.filter((start) => start > now - WINDOW_MS && start <= now).length,
  }
}

const byKey = (a: Ranked, b: Ranked) => byNameKey(a.name, b.name)

const byRecency = (a: Ranked, b: Ranked) => b.lastUse - a.lastUse || b.usesInWindow - a.usesInWindow || byKey(a, b)

const byUses = (a: Ranked, b: Ranked) => b.usesInWindow - a.usesInWindow || b.lastUse - a.lastUse || byKey(a, b)

// The names offered as chips, the usual company first: the 3 used last, then by uses in the 60 days
// before now, then the names unused for 60 days, 10 at most, in an order that holds from one call
// to the next; then each selected name not among them, a new one included.
export function chipsToShow(known: readonly KnownName[], selected: readonly string[], now: number): string[] {
  const all = known.map((name) => rank(name, now))
  const recent = [...all].sort(byRecency).slice(0, RECENT)
  const rest = all.filter((ranked) => !recent.includes(ranked)).sort(byUses)
  const shown = [...recent, ...rest].slice(0, SHOWN).map((ranked) => ranked.name)
  const knownNames = known.map(({ name }) => name)
  for (const name of selected) {
    if (!isNameSelected(shown, name)) shown.push(nameWithKey(knownNames, name) ?? name.trim())
  }
  return shown
}
