import type { RefObject } from 'react'
import { Alert } from 'react-native'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { tellOutcome } from '../components/tellOutcome'
import { showToast } from '../components/toast'
import { capitalised } from './format'
import type { NameChanges } from './nameChanges'
import { RenameSheet } from './RenameSheet'

// A name with its row in the pair's names.
export interface StoredName {
  id: number
  name: string
}

// The rename of a stored name: its sheet, which its holder presents through the ref, and which asks
// to merge when another name holds the new one. A toast confirms the change, or says it failed, the
// names left as they were.
export function StoredNameRename({
  ref,
  item,
  names,
  noun,
  changes,
  onChanged,
  onDismiss,
}: {
  ref: RefObject<BottomSheetModal | null>
  item: StoredName
  names: readonly StoredName[]
  noun: string
  changes: Pick<NameChanges, 'rename' | 'merge'>
  // The name the item goes by now: its new one, or the one it was merged into.
  onChanged?: (name: string) => void
  onDismiss: () => void
}) {
  const Noun = capitalised(noun)

  const merge = (intoId: number, into: string) => {
    ref.current?.dismiss()
    return tellOutcome(() => changes.merge(item.id, intoId), {
      failed: () => showToast(`Could not merge the ${noun}`),
      done: () => {
        onChanged?.(into)
        showToast(`${Noun} merged`)
      },
    })
  }

  const askToMerge = (intoId: number, typed: string) => {
    const into = names.find((n) => n.id === intoId)?.name ?? typed
    Alert.alert(`Merge ${noun}`, `Merge "${item.name}" into "${into}"? Every activity with "${item.name}" will list "${into}".`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Merge', style: 'destructive', onPress: () => void merge(intoId, into) },
    ])
  }

  const rename = (name: string) =>
    tellOutcome(() => changes.rename(item.id, name), {
      failed: () => showToast(`Could not rename the ${noun}`),
      done: (outcome) => {
        if (outcome.kind === 'taken') {
          askToMerge(outcome.id, name)
          return
        }
        ref.current?.dismiss()
        onChanged?.(name)
        showToast(`${Noun} renamed`)
      },
    })

  return <RenameSheet ref={ref} name={item.name} noun={noun} onRename={rename} onDismiss={onDismiss} />
}
