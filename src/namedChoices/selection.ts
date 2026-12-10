import { nameKey, nameWithKey } from '../data/namedLinks/nameKey'

// The names selected, one per key, in the order they were selected.

export function isNameSelected(selection: readonly string[], name: string): boolean {
  return nameWithKey(selection, name) !== undefined
}

export function toggledName(selection: readonly string[], name: string): readonly string[] {
  const key = nameKey(name)
  return isNameSelected(selection, name) ? selection.filter((selected) => nameKey(selected) !== key) : [...selection, name]
}

export function withName(selection: readonly string[], name: string): readonly string[] {
  return isNameSelected(selection, name) ? selection : [...selection, name]
}
