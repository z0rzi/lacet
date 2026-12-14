import type { MaterialCommunityIcons } from '@expo/vector-icons'
import { AppColors } from '../theme/colors'

// `name` prefixes the accessibility labels of the controls built from this field. A field with an
// `icon` shows it on each value's chip.
export interface EnumField<T extends string> {
  name: string
  values: readonly T[]
  label: (value: T) => string
  color: (value: T, colors: AppColors) => string
  icon?: (value: T) => keyof typeof MaterialCommunityIcons.glyphMap
}

// The accessibility label of the control that picks one value.
export function valueLabel<T extends string>(field: EnumField<T>, value: T): string {
  return `${field.name} ${field.label(value)}`
}
