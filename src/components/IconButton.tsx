import { forwardRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { ControlTokens } from '../theme/tokens'

const TOUCH_TARGET = 44
const COMPACT_WIDTH = 32

// A bare icon on a 44 dp target, for an icon-only action inside a row of text (a ⋮, a ✕). Compact
// is for icon actions that sit side by side: the target keeps its height and narrows, and each
// button's target is its own box, never its neighbour's. Map controls, which wear a round surface,
// are ControlButton.
export const IconButton = forwardRef<View, {
  icon: keyof typeof Ionicons.glyphMap
  color: string
  accessibilityLabel: string
  onPress: () => void
  size?: number
  disabled?: boolean
  compact?: boolean
}>(function IconButton({ icon, color, accessibilityLabel, onPress, size = 20, disabled = false, compact = false }, ref) {
  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, compact && styles.compact, disabled && styles.disabled]}
    >
      <Ionicons name={icon} size={size} color={color} />
    </Pressable>
  )
})

const styles = StyleSheet.create({
  button: { width: TOUCH_TARGET, height: TOUCH_TARGET, alignItems: 'center', justifyContent: 'center' },
  compact: { width: COMPACT_WIDTH },
  disabled: { opacity: ControlTokens.disabledOpacity },
})
