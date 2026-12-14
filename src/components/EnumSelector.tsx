import { StyleSheet } from 'react-native'
import { afterTap } from './afterTap'
import { ChipRow } from './ChipRow'
import { EnumChip } from './EnumChip'
import { EnumField } from './enumField'

// One value of a field, as chips. A required choice always gives the value tapped; an `optional` one
// gives none on a tap on the value already chosen.
export function EnumSelector<T extends string>({
  field,
  value,
  ...choice
}: {
  field: EnumField<T>
  value: T | null
} & ({ optional?: false; onChange: (value: T) => void } | { optional: true; onChange: (value: T | null) => void })) {
  const onTap = (tapped: T) => (choice.optional ? choice.onChange(afterTap(value, tapped)) : choice.onChange(tapped))
  return (
    <ChipRow>
      {field.values.map((v) => (
        <EnumChip key={v} field={field} value={v} selected={v === value} onPress={() => onTap(v)} style={styles.chip} />
      ))}
    </ChipRow>
  )
}

const styles = StyleSheet.create({
  chip: { flexGrow: 1 },
})
