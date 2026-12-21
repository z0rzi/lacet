import { Pressable, StyleSheet, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { ControlTokens } from '../theme/tokens'
import { useTheme } from '../theme/useTheme'

// A line of the card that acts on the card itself rather than on its subject: an icon and its words, or its
// words alone, centered.
export function CardAction({
  icon,
  label,
  onPress,
  disabled = false,
}: {
  icon?: keyof typeof Ionicons.glyphMap
  label: string
  onPress: () => void
  disabled?: boolean
}) {
  const c = useTheme()
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.action, !icon && styles.centered, disabled && styles.disabled]}
    >
      {icon && <Ionicons name={icon} size={18} color={c.onSurfaceVariant} />}
      <Text style={[styles.label, { color: c.onSurfaceVariant }]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  action: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8 },
  centered: { justifyContent: 'center' },
  label: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  disabled: { opacity: ControlTokens.disabledOpacity },
})
