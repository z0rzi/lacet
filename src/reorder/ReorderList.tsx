import { useMemo, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Gesture, GestureDetector, type GestureType } from 'react-native-gesture-handler'
import Sortable, { useItemContext } from 'react-native-sortables'
import { COMPACT_WIDTH, TOUCH_TARGET } from '../components/IconButton'
import { useTheme } from '../theme/useTheme'
import { useReorderScroll } from './reorderScroll'

// How near the scroll's edge a dragged row starts it, and how far past the list it goes.
const EDGE = 75
const PAST_LIST = 50

// Rows put in order by dragging each from the `ReorderHandle` it draws. A row is known by its code, and
// stays between the list's ends. Told the new order, and the row that moved, once it is dropped
// elsewhere than where it was: never for a drag that is cancelled. Mounted with no rows too, so that it
// follows its scroll from the start.
export function ReorderList<Row extends string>({
  rows,
  renderRow,
  onReorder,
}: {
  rows: readonly Row[]
  renderRow: (row: Row, place: number) => ReactNode
  onReorder: (order: Row[], moved: Row) => void
}) {
  const { scrollRef, coveredBottom } = useReorderScroll()
  return (
    <Sortable.Grid
      customHandle
      data={[...rows]}
      renderItem={({ item, index }) => renderRow(item, index)}
      onDragEnd={({ data, fromIndex, toIndex }) => {
        if (toIndex !== fromIndex) onReorder(data, data[toIndex])
      }}
      // A handle is there to be dragged: the drag waits for no hold, and a finger that leaves at once
      // does not lose it.
      dragActivationDelay={0}
      dragActivationFailOffset={Infinity}
      overDrag="none"
      enableActiveItemSnap={false}
      activeItemScale={1}
      itemEntering={null}
      itemExiting={null}
      itemsLayoutTransitionMode="reorder"
      scrollableRef={scrollRef}
      autoScrollActivationOffset={[EDGE, EDGE + coveredBottom]}
      autoScrollMaxOverscroll={[PAST_LIST, PAST_LIST + coveredBottom]}
    />
  )
}

// What a row of a reorder list is dragged by, as wide as the compact icon buttons it stands beside.
export function ReorderHandle({ label }: { label: string }) {
  const c = useTheme()
  const { gesture: drag } = useItemContext()
  // The library's drag starts two frames after the touch, long enough for a quick finger to pull the
  // sheet or scroll it instead. This one is active as the finger lands, which rules both out.
  const claim = useMemo(
    () =>
      Gesture.Manual()
        .simultaneousWithExternalGesture(drag as GestureType)
        .onTouchesDown((_, touch) => {
          'worklet'
          touch.activate()
        })
        .onTouchesUp((_, touch) => {
          'worklet'
          touch.end()
        }),
    [drag],
  )
  return (
    <Sortable.Handle>
      <GestureDetector gesture={claim}>
        <View accessible accessibilityLabel={label} style={styles.handle}>
          <Ionicons name="reorder-three-outline" size={20} color={c.onSurfaceVariant} />
        </View>
      </GestureDetector>
    </Sortable.Handle>
  )
}

const styles = StyleSheet.create({
  handle: { width: COMPACT_WIDTH, height: TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
})
