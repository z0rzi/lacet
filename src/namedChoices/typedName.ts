import { nameKey, nameWithKey } from '../data/namedLinks/nameKey'

// The name a typed one means, against the selection then the known names: one with its key, in its
// spelling; otherwise a new name, trimmed; nothing when blank.
export function nameMeant(typed: string, known: readonly string[], selected: readonly string[]): string | null {
  if (nameKey(typed).length === 0) return null
  return nameWithKey([...selected, ...known], typed) ?? typed.trim()
}

// The known names whose key starts with the typed one's; none while it is blank.
export function namesStartingWith(typed: string, known: readonly string[]): string[] {
  const key = nameKey(typed)
  if (key.length === 0) return []
  return known.filter((name) => nameKey(name).startsWith(key))
}
