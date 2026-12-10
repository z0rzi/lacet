import type { FeatureIcon } from '../features/features'
import { EntityListItem } from '../components/EntityListItem'
import { EntitySummary } from '../components/EntitySummary'
import { ListScreen } from '../components/ListScreen'
import { useActionsMenuTarget } from '../components/useActionsMenuTarget'
import { NameActions } from './NameActions'
import type { ListedName, NameChanges } from './nameChanges'
import { activityCount, capitalised } from './format'

// The names of a pair, in the order given (by key, as the repository reads them), each with its count
// of activities and its ⋮ menu, which a tap on the row opens too.
export function NamesPage({
  names,
  noun,
  icon,
  emptyMessage,
  changes,
}: {
  names: readonly ListedName[]
  // What one name is, lower-case: "companion".
  noun: string
  // The icon of the feature whose names these are.
  icon: FeatureIcon
  emptyMessage: string
  changes: NameChanges
}) {
  const { target, open, closeMenu, drop } = useActionsMenuTarget<ListedName>(names)
  return (
    <>
      <ListScreen
        items={names}
        keyOf={(n) => String(n.id)}
        emptyMessage={emptyMessage}
        renderItem={(n) => (
          <EntityListItem
            icon={{ set: 'ionicons', name: icon }}
            title={n.name}
            summary={<EntitySummary badges={[]} lines={[activityCount(n.count)]} />}
            pressAccessibilityLabel={`Actions for ${n.name}`}
            actions={{ accessibilityLabel: `${capitalised(noun)} actions`, onOpen: (anchor) => open(n, anchor) }}
          />
        )}
      />
      {target && (
        <NameActions
          key={target.item.id}
          item={target.item}
          anchor={target.anchor}
          names={names}
          noun={noun}
          changes={changes}
          onCloseMenu={closeMenu}
          onDone={drop}
        />
      )}
    </>
  )
}
