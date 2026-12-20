import { useMemo, useState } from 'react'
import { nameKey } from '../data/namedLinks/nameKey'
import type { LinksField } from '../fields/storedFields'
import { ChipRename, type ChipName } from '../namedChoices/ChipRename'
import { chipsToShow } from '../namedChoices/chipsToShow'
import { NameChips } from '../namedChoices/NameChips'
import { toggledName, withName, withNameChanged } from '../namedChoices/selection'
import { nameMeant, namesStartingWith } from '../namedChoices/typedName'
import { loggedNameChanges } from '../store/loggedNameChanges'
import { useNamedUses } from '../store/namedUses'

// A links field's input on the save form: the names its pair knows as chips, the selection one name
// per key. A name typed new joins the selection only; it is stored with the activity. A long-press
// renames a name, and the selection follows it. Whether the box is open is the form's.
export function NamesInput({
  field,
  value,
  onChange,
  whileBusy,
  open,
  onOpen,
  onClose,
}: {
  field: LinksField
  value: readonly string[]
  // Given the names selected by then, as a rename may end after another change.
  onChange: (change: (names: readonly string[]) => readonly string[]) => void
  // Runs a write to the stored names, the form not saved until it ends.
  whileBusy: <T>(write: () => Promise<T>) => Promise<T>
  open: boolean
  onOpen: () => void
  onClose: () => void
}) {
  const uses = useNamedUses(field.pair)
  // The chips' window ends when the form opens, so their order holds while it is filled.
  const [now] = useState(Date.now)
  const known = useMemo(() => uses.map((use) => use.name), [uses])
  const changes = useMemo(() => {
    const { rename, merge } = loggedNameChanges(field.pair)
    return {
      rename: (id: number, name: string) => whileBusy(() => rename(id, name)),
      merge: (fromId: number, intoId: number) => whileBusy(() => merge(fromId, intoId)),
    }
  }, [field.pair, whileBusy])
  const [renaming, setRenaming] = useState<ChipName | null>(null)
  return (
    <>
      <NameChips
        label={field.label}
        noun={field.noun.one}
        names={chipsToShow(uses, value, now)}
        selected={value}
        suggestionsFor={(typed) => namesStartingWith(typed, known)}
        onToggle={(name) => onChange((names) => toggledName(names, name))}
        onAdd={(typed) => {
          const name = nameMeant(typed, known, value)
          if (name !== null) onChange((names) => withName(names, name))
        }}
        onRename={(name) => setRenaming({ id: uses.find((use) => nameKey(use.name) === nameKey(name))?.id ?? null, name })}
        open={open}
        onOpen={onOpen}
        onClose={onClose}
      />
      {renaming && (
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
