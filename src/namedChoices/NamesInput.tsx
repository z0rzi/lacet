import { useMemo, useState } from 'react'
import { nameKey } from '../data/namedLinks/nameKey'
import type { LinksField } from '../fields/storedFields'
import { ChipRename, type ChipName } from './ChipRename'
import { chipsToShow } from './chipsToShow'
import { NameChips } from './NameChips'
import { toggledName, withName, withNameChanged } from './selection'
import { nameMeant, namesStartingWith } from './typedName'
import { loggedNameChanges } from '../store/loggedNameChanges'
import { useNamedUses } from '../store/namedUses'

// A links field's input, on the save form or in a sheet: the names its pair knows as chips, the
// selection one name per key. A name typed new joins the selection only; it is stored with the
// activity. On a form that can wait for it, a long-press renames a name, and the selection follows
// it. Whether the box is open is the holder's.
export function NamesInput({
  field,
  label = field.label,
  inSheet,
  value,
  onChange,
  whileBusy,
  open,
  onOpen,
  onClose,
}: {
  field: LinksField
  // What the names are asked as, where that is not the field's own label.
  label?: string
  inSheet?: boolean
  value: readonly string[]
  // Given the names selected by then, as a rename may end after another change.
  onChange: (change: (names: readonly string[]) => readonly string[]) => void
  // Runs a write to the stored names, the form not saved until it ends. Without it no name is renamed.
  whileBusy?: <T>(write: () => Promise<T>) => Promise<T>
  open: boolean
  onOpen: () => void
  onClose: () => void
}) {
  const uses = useNamedUses(field.pair)
  // The chips' window ends when the input mounts, so their order holds while it is filled.
  const [now] = useState(Date.now)
  const known = useMemo(() => uses.map((use) => use.name), [uses])
  const changes = useMemo(() => {
    if (!whileBusy) return null
    const { rename, merge } = loggedNameChanges(field.pair)
    return {
      rename: (id: number, name: string) => whileBusy(() => rename(id, name)),
      merge: (fromId: number, intoId: number) => whileBusy(() => merge(fromId, intoId)),
    }
  }, [field.pair, whileBusy])
  const [renaming, setRenaming] = useState<ChipName | null>(null)
  const openRename = (name: string) =>
    setRenaming({ id: uses.find((use) => nameKey(use.name) === nameKey(name))?.id ?? null, name })
  return (
    <>
      <NameChips
        label={label}
        noun={field.noun.one}
        inSheet={inSheet}
        names={chipsToShow(uses, value, now)}
        selected={value}
        suggestionsFor={(typed) => namesStartingWith(typed, known)}
        onToggle={(name) => onChange((names) => toggledName(names, name))}
        onAdd={(typed) => {
          const name = nameMeant(typed, known, value)
          if (name !== null) onChange((names) => withName(names, name))
        }}
        onRename={changes ? openRename : undefined}
        open={open}
        onOpen={onOpen}
        onClose={onClose}
      />
      {changes && renaming && (
        <ChipRename
          key={renaming.name}
          item={renaming}
          names={uses}
          selected={value}
          noun={field.noun.one}
          changes={changes}
          onChanged={(name) => onChange((names) => withNameChanged(names, renaming.name, name))}
          onDone={() => setRenaming(null)}
        />
      )}
    </>
  )
}
