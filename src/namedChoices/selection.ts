import { nameKey, nameWithKey } from '../data/namedLinks/nameKey'

// The names selected, one per key, in the order they were selected.

export function isNameSelected(selection: readonly string[], name: string): boolean {
  return nameWithKey(selection, name) !== undefined
}

export function withoutName(selection: readonly string[], name: string): readonly string[] {
  const key = nameKey(name)
  return selection.filter((selected) => nameKey(selected) !== key)
}

export function toggledName(selection: readonly string[], name: string): readonly string[] {
  return isNameSelected(selection, name) ? withoutName(selection, name) : [...selection, name]
}

export function withName(selection: readonly string[], name: string): readonly string[] {
  return isNameSelected(selection, name) ? selection : [...selection, name]
}

// The selection once `from` goes by `to`: the name selected takes it in place, or leaves when `to`
// is selected already. A name that is not selected changes nothing.
export function withNameChanged(selection: readonly string[], from: string, to: string): readonly string[] {
  if (!isNameSelected(selection, from)) return selection
  const others = withoutName(selection, from)
  if (isNameSelected(others, to)) return others
  const key = nameKey(from)
  return selection.map((selected) => (nameKey(selected) === key ? to : selected))
}
