// The key two names match on: the same person typed in another case, with spaces around, or with
// its accents composed differently. Computed here, not in SQL: SQLite folds ASCII only.
export function nameKey(name: string): string {
  return name.trim().normalize('NFC').toLowerCase()
}

// The name of `names` with `name`'s key, in its own spelling; none when no name has it.
export function nameWithKey(names: readonly string[], name: string): string | undefined {
  const key = nameKey(name)
  return names.find((known) => nameKey(known) === key)
}

// One name per key, the first spelling kept, trimmed; a blank name is none.
export function distinctNames(names: readonly string[]): string[] {
  const byKey = new Map<string, string>()
  for (const name of names) {
    const key = nameKey(name)
    if (key.length > 0 && !byKey.has(key)) byKey.set(key, name.trim())
  }
  return [...byKey.values()]
}

// The order names are shown in: by their key.
export const byNameKey = (a: string, b: string): number => nameKey(a).localeCompare(nameKey(b))
