import { ChipRow } from './ChipRow'
import { EnumChip } from './EnumChip'
import { EnumField } from './enumField'

export function EnumMultiSelector<T extends string>({
  field,
  selected,
  onToggle,
}: {
  field: EnumField<T>
  selected: ReadonlySet<T>
  onToggle: (value: T) => void
}) {
  return (
    <ChipRow>
      {field.values.map((v) => (
        <EnumChip key={v} field={field} value={v} selected={selected.has(v)} onPress={() => onToggle(v)} />
      ))}
    </ChipRow>
  )
}
