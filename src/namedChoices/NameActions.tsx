import { useRef } from 'react'
import { Alert } from 'react-native'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { ActionsMenu, type MenuAnchor } from '../components/ActionsMenu'
import { tellOutcome } from '../components/tellOutcome'
import { showToast } from '../components/toast'
import type { ListedName, NameChanges } from './nameChanges'
import { StoredNameRename } from './StoredNameRename'
import { activityCount, capitalised } from './format'

// A name's ⋮ menu: Rename opens its sheet; Delete asks first, with the count of activities the name
// leaves, and a toast confirms it, or says it failed, the list left as it was. The sheet stays
// mounted while the menu is closed, since a menu item opens it.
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

  const deleteIt = () =>
    tellOutcome(() => changes.remove(item.id), {
      failed: () => showToast(`Could not delete the ${noun}`),
      done: () => showToast(`${Noun} deleted`),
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
      <StoredNameRename ref={sheet} item={item} names={names} noun={noun} changes={changes} onDismiss={onDone} />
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
