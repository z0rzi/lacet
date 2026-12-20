import { useEffect, useRef } from 'react'
import { Keyboard } from 'react-native'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import type { NameChanges } from './nameChanges'
import { RenameSheet } from './RenameSheet'
import { StoredNameRename, type StoredName } from './StoredNameRename'
import { withoutName } from './selection'
import { nameMeant } from './typedName'

// The name of a chip being renamed, with its id once it is stored.
export interface ChipName {
  id: number | null
  name: string
}

// The rename of a chip's name, its sheet open from the start, the keyboard closed as it opens and as
// it closes. A stored name is renamed or merged in the pair at once; one that is only selected
// changes in the selection alone, into the name the typed one means.
export function ChipRename({
  item,
  names,
  selected,
  noun,
  changes,
  onChanged,
  onDone,
}: {
  item: ChipName
  names: readonly StoredName[]
  selected: readonly string[]
  noun: string
  changes: Pick<NameChanges, 'rename' | 'merge'>
  onChanged: (name: string) => void
  onDone: () => void
}) {
  const sheet = useRef<BottomSheetModal>(null)
  useEffect(() => {
    Keyboard.dismiss()
    sheet.current?.present()
  }, [])
  // The sheet's box still has the focus here: left to it, Android hands it to a box of the form,
  // the keyboard staying open.
  const onDismiss = () => {
    Keyboard.dismiss()
    onDone()
  }

  const { id, name } = item
  if (id !== null) {
    return (
      <StoredNameRename ref={sheet} item={{ id, name }} names={names} noun={noun} changes={changes} onChanged={onChanged} onDismiss={onDismiss} />
    )
  }

  const changeSelected = async (typed: string) => {
    onChanged(nameMeant(typed, names.map((known) => known.name), withoutName(selected, name)) ?? name)
    sheet.current?.dismiss()
  }
  return <RenameSheet ref={sheet} name={name} noun={noun} onRename={changeSelected} onDismiss={onDismiss} />
}
