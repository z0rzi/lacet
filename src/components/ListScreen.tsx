import { ReactElement, ReactNode } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../theme/useTheme'
import { MessageScreen } from './MessageScreen'

export function ListScreen<T>({
  items,
  keyOf,
  renderItem,
  emptyMessage,
  footer,
}: {
  items: readonly T[]
  keyOf: (item: T) => string
  renderItem: (item: T) => ReactElement
  emptyMessage: string
  footer?: ReactNode
}) {
  const c = useTheme()
  const insets = useSafeAreaInsets()

  return (
    <View style={[styles.screen, { backgroundColor: c.background }]}>
      {items.length === 0 ? (
        <MessageScreen message={emptyMessage} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={keyOf}
          renderItem={({ item }) => renderItem(item)}
          contentContainerStyle={[styles.list, footer ? null : { paddingBottom: insets.bottom + 8 }]}
        />
      )}
      {footer ? <View style={{ padding: 16, paddingBottom: insets.bottom + 16 }}>{footer}</View> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { gap: 8, paddingVertical: 8 },
})
