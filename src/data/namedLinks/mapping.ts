import { byNameKey } from './nameKey'
import type { NamedUses } from './types'

interface LinkedNameRow {
  activityId: number
  name: string
}

// A name with the start of one activity it is linked to, none for a name on no activity.
interface NamedUseRow {
  id: number
  name: string
  startedAt: number | null
}

// Each activity's names, sorted by key; an activity with none is absent.
export function namesByActivity(rows: readonly LinkedNameRow[]): Map<number, string[]> {
  const byActivity = new Map<number, string[]>()
  for (const { activityId, name } of rows) byActivity.set(activityId, [...(byActivity.get(activityId) ?? []), name])
  for (const names of byActivity.values()) names.sort(byNameKey)
  return byActivity
}

// Each name once, with the starts of its activities, sorted by key.
export function namedUses(rows: readonly NamedUseRow[]): NamedUses[] {
  const byId = new Map<number, NamedUses>()
  for (const { id, name, startedAt } of rows) {
    const uses = byId.get(id) ?? { id, name, activityStarts: [] }
    if (startedAt !== null) uses.activityStarts.push(startedAt)
    byId.set(id, uses)
  }
  return [...byId.values()].sort((a, b) => byNameKey(a.name, b.name))
}
