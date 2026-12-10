import { useMemo, useState } from 'react'
import type { NamedLinksPairCode } from '../fields/storedFields'
import { chipsToShow } from '../namedChoices/chipsToShow'
import { NameChips } from '../namedChoices/NameChips'
import { toggledName, withName } from '../namedChoices/selection'
import { nameMeant, namesStartingWith } from '../namedChoices/typedName'
import { useNamedUses } from '../store/namedUses'

// A links field's input on the save form: the names its pair knows as chips, the selection one name
// per key. A name typed new joins the selection only; it is stored with the activity.
export function NamesInput({
  pair,
  label,
  value,
  onChange,
}: {
  pair: NamedLinksPairCode
  label: string
  value: readonly string[]
  onChange: (names: readonly string[]) => void
}) {
  const uses = useNamedUses(pair)
  // The chips' window ends when the form opens, so their order holds while it is filled.
  const [now] = useState(Date.now)
  const known = useMemo(() => uses.map((use) => use.name), [uses])
  return (
    <NameChips
      label={label}
      names={chipsToShow(uses, value, now)}
      selected={value}
      suggestionsFor={(typed) => namesStartingWith(typed, known)}
      onToggle={(name) => onChange(toggledName(value, name))}
      onAdd={(typed) => {
        const name = nameMeant(typed, known, value)
        if (name !== null) onChange(withName(value, name))
      }}
    />
  )
}
