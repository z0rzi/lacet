import { StyleProp, ViewStyle } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { ChipBody } from './ChipBody'
import { EnumField } from './enumField'

export function EnumChip<T extends string>({
  field,
  value,
  selected,
  onPress,
  style,
}: {
  field: EnumField<T>
  value: T
  selected: boolean
  onPress: () => void
  style?: StyleProp<ViewStyle>
}) {
  const c = useTheme()
  return (
    <ChipBody
      label={field.label(value)}
      icon={field.icon?.(value)}
      color={field.color(value, c)}
      accessibilityLabel={`${field.name} ${field.label(value)}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={style}
    />
  )
}
