import { useRef } from 'react'
import { Alert } from 'react-native'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { ActionsMenu, type MenuAnchor } from '../components/ActionsMenu'
import { tellOutcome } from '../components/tellOutcome'
import { showToast } from '../components/toast'
import type { ListedName, NameChanges } from './nameChanges'
import { RenameSheet } from './RenameSheet'
import { activityCount, capitalised } from './format'

// A name's ⋮ menu: Rename opens its sheet, which asks to merge when another name holds the new one;
// Delete asks first, with the count of activities the name leaves. A toast confirms each change, or
// says it failed, the list left as it was. The sheet stays mounted while the menu is closed, since
// a menu item opens it.
export function NameActions({
  item,
  anchor,
  names,
  noun,
  changes,
  onCloseMenu,
  onDone,
}: {
  item: ListedName
  anchor: MenuAnchor | null
  names: readonly ListedName[]
  noun: string
  changes: NameChanges
  onCloseMenu: () => void
  // The sheet closed: the name is no longer acted on.
  onDone: () => void
}) {
  const sheet = useRef<BottomSheetModal>(null)
  const Noun = capitalised(noun)

  const merge = (intoId: number) => {
    sheet.current?.dismiss()
    return tellOutcome(() => changes.merge(item.id, intoId), {
      failed: () => showToast(`Could not merge the ${noun}`),
      done: () => showToast(`${Noun} merged`),
    })
  }

  const deleteIt = () =>
    tellOutcome(() => changes.remove(item.id), {
      failed: () => showToast(`Could not delete the ${noun}`),
      done: () => showToast(`${Noun} deleted`),
    })

  const askToMerge = (intoId: number, typed: string) => {
    const into = names.find((n) => n.id === intoId)?.name ?? typed
    Alert.alert(`Merge ${noun}`, `Merge "${item.name}" into "${into}"? Every activity with "${item.name}" will list "${into}".`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Merge', style: 'destructive', onPress: () => void merge(intoId) },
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
        sheet.current?.dismiss()
        showToast(`${Noun} renamed`)
      },
    })

  const remove = () => {
    Alert.alert(
      `Delete ${noun}`,
      `Delete "${item.name}"? "${item.name}" is removed from ${activityCount(item.count)}. The activities are kept.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void deleteIt() },
      ],
    )
  }

  return (
    <>
      <RenameSheet ref={sheet} name={item.name} noun={noun} onRename={rename} onDismiss={onDone} />
      {anchor && (
        <ActionsMenu
          items={[
            { label: 'Rename', onPress: () => sheet.current?.present() },
            { label: 'Delete', danger: true, onPress: remove },
          ]}
          anchor={anchor}
          onClose={onCloseMenu}
        />
      )}
    </>
  )
}
