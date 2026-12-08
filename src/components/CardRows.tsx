import { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../theme/useTheme'
import type { MenuAnchor } from './ActionsMenu'
import { ActionsMenuButton } from './ActionsMenuButton'
import { EnumBadge } from './EnumBadge'
import { EnumField } from './enumField'

// An entity card's first row: its name, wrapping, then any marks of its state, then its ⋮.
export function CardTitleRow({
  name,
  actions,
  children,
}: {
  name: string
  actions: { accessibilityLabel: string; onOpen: (anchor: MenuAnchor) => void }
  children?: ReactNode
}) {
  const c = useTheme()
  return (
    <View style={styles.titleRow}>
      <Text style={[styles.name, { color: c.panelContent }]}>{name}</Text>
      {children}
      <ActionsMenuButton accessibilityLabel={actions.accessibilityLabel} onOpen={actions.onOpen} />
    </View>
  )
}

// A card's title, filling its row: a word in its field's colour, then the rest of the line when there
// is one, wrapping together.
export function CardTitleText<T extends string>({
  word,
  rest,
}: {
  word: { field: EnumField<T>; value: T; text: string }
  rest: string | null
}) {
  const c = useTheme()
  return (
    <Text style={[styles.name, { color: c.panelContent }]}>
      <Text style={{ color: word.field.color(word.value, c) }}>{word.text}</Text>
      {rest === null ? null : ` ${rest}`}
    </Text>
  )
}

// The row under it: the entity's badges, each from its own field, and beside them a line in the
// secondary text when given. Not EntitySummary: the card sets the badges apart in a row, where a list
// row runs its badge into its first line.
export function CardSummaryRow<T extends readonly string[]>({
  badges,
  text,
}: {
  badges: { [K in keyof T]: { field: EnumField<T[K]>; value: T[K] } }
  text?: string
}) {
  const c = useTheme()
  return (
    <View style={styles.summaryRow}>
      {badges.map((badge) => (
        <EnumBadge key={badge.field.name} field={badge.field} value={badge.value} />
      ))}
      {text != null && <Text style={[styles.summary, { color: c.onSurfaceVariant }]}>{text}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontSize: 18, fontWeight: '700', flex: 1 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  summary: { fontSize: 13, flexShrink: 1 },
})
