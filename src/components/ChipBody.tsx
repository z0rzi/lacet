import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native'
import { useTheme } from '../theme/useTheme'

// A chip's look: outlined in its colour, filled with it while selected. What a long-press on it does
// is offered to a screen reader by its label.
export function ChipBody({
  label,
  icon,
  color,
  accessibilityLabel,
  accessibilityState,
  onPress,
  longPress,
  style,
}: {
  label: string
  icon?: keyof typeof MaterialCommunityIcons.glyphMap
  color: string
  accessibilityLabel: string
  accessibilityState: { selected: boolean }
  onPress: () => void
  longPress?: { label: string; onLongPress: () => void }
  style?: StyleProp<ViewStyle>
}) {
  const c = useTheme()
  const { selected } = accessibilityState
  const content = selected ? c.surface : color
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityState}
      onPress={onPress}
      onLongPress={longPress?.onLongPress}
      accessibilityActions={longPress && [{ name: 'longpress', label: longPress.label }]}
      onAccessibilityAction={longPress && (({ nativeEvent }) => nativeEvent.actionName === 'longpress' && longPress.onLongPress())}
      style={[styles.chip, { borderColor: color, backgroundColor: selected ? color : 'transparent' }, style]}
    >
      {icon && <MaterialCommunityIcons name={icon} size={18} color={content} />}
      <Text style={{ color: content, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  )
}

// A chip's border, which a text box standing in for a chip takes too.
export const CHIP_OUTLINE = { borderRadius: 10, borderWidth: 1.5 } as const

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    ...CHIP_OUTLINE,
  },
})
