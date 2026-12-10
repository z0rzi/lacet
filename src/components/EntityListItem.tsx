import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons'
import { ReactNode, useRef } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../theme/useTheme'
import type { MenuAnchor } from './ActionsMenu'
import { ActionsMenuButton, type ActionsMenuOpener } from './ActionsMenuButton'

// A row's icon: a sport's, from Material Community Icons, or a feature's, from Ionicons.
type RowIcon =
  | { set: 'material'; name: keyof typeof MaterialCommunityIcons.glyphMap }
  | { set: 'ionicons'; name: keyof typeof Ionicons.glyphMap }

function RowGlyph({ icon, size, color }: { icon: RowIcon; size: number; color: string }) {
  return icon.set === 'material' ? (
    <MaterialCommunityIcons name={icon.name} size={size} color={color} />
  ) : (
    <Ionicons name={icon.name} size={size} color={color} />
  )
}

type RowActions = { accessibilityLabel: string; onOpen: (anchor: MenuAnchor) => void }

// What a tap on the row does: its own action, or, with none, open its actions menu, anchored on its ⋮.
type RowPress = { onPress: () => void; actions?: RowActions } | { onPress?: undefined; actions: RowActions }

// `card` is a list screen's row; `compact` is a row inside a panel (a card's list), outlined
// rather than filled, its icon small with no thumbnail, the selected one outlined in the accent.
export function EntityListItem({
  icon,
  title,
  summary,
  description,
  onPress,
  pressAccessibilityLabel,
  actions,
  variant = 'card',
  selected = false,
}: {
  icon: RowIcon
  title: string
  // Under the title: the entity's badge and summary lines, as EntitySummary draws them.
  summary: ReactNode
  // Under the title, before the summary, cut to two lines.
  description?: string | null
  pressAccessibilityLabel: string
  variant?: 'card' | 'compact'
  selected?: boolean
} & RowPress) {
  const c = useTheme()
  const opener = useRef<ActionsMenuOpener>(null)
  const compact = variant === 'compact'
  return (
    <View
      style={
        compact
          ? [styles.compact, { borderColor: selected ? c.controlAccent : c.panelDivider }]
          : [styles.card, { backgroundColor: c.surface }]
      }
    >
      <Pressable
        accessibilityLabel={pressAccessibilityLabel}
        accessibilityState={{ selected }}
        onPress={onPress ?? (() => opener.current?.open())}
        style={styles.body}
      >
        {compact ? (
          <RowGlyph icon={icon} size={20} color={c.onSurfaceVariant} />
        ) : (
          <View style={[styles.thumb, { backgroundColor: c.background }]}>
            <RowGlyph icon={icon} size={28} color={c.onSurfaceVariant} />
          </View>
        )}
        <View style={[styles.info, compact ? styles.besideIcon : styles.besideThumb]}>
          <Text
            style={compact ? [styles.compactName, { color: c.panelContent }] : [styles.name, { color: c.onSurface }]}
            numberOfLines={2}
          >
            {title}
          </Text>
          {description != null && (
            <Text style={[styles.description, { color: c.onSurfaceVariant }]} numberOfLines={2}>
              {description}
            </Text>
          )}
          {summary}
        </View>
      </Pressable>
      {actions && <ActionsMenuButton ref={opener} accessibilityLabel={actions.accessibilityLabel} onOpen={actions.onOpen} />}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 12, marginHorizontal: 16 },
  compact: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 10, borderWidth: 1 },
  body: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  thumb: { width: 64, height: 64, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 4 },
  besideThumb: { marginLeft: 12 },
  besideIcon: { marginLeft: 10 },
  name: { fontSize: 16, fontWeight: '700' },
  compactName: { fontSize: 14, fontWeight: '600' },
  description: { fontSize: 13, lineHeight: 18 },
})
