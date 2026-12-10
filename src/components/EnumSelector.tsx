import { StyleSheet } from 'react-native'
import { ChipRow } from './ChipRow'
import { EnumChip } from './EnumChip'
import { EnumField } from './enumField'

export function EnumSelector<T extends string>({
  field,
  value,
  onChange,
}: {
  field: EnumField<T>
  value: T | null
  onChange: (value: T) => void
}) {
  return (
    <ChipRow>
      {field.values.map((v) => (
        <EnumChip key={v} field={field} value={v} selected={v === value} onPress={() => onChange(v)} style={styles.chip} />
      ))}
    </ChipRow>
  )
}

const styles = StyleSheet.create({
  chip: { flexGrow: 1 },
})
