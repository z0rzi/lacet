import { useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'
import { CHIP_OUTLINE, ChipBody } from '../components/ChipBody'
import { ChipRow } from '../components/ChipRow'
import { useRoomUnderFocusedBox } from '../components/form'
import { useTheme } from '../theme/useTheme'
import { isNameSelected } from './selection'

// Names to tap as chips, then "+", which turns into a text box in place: Enter, or a tap on a name
// suggested under it, adds the typed name. The box turns back into "+" then, and when it is left
// for another chip or another field, its text dropped. A form keeps the suggestions above the
// keyboard with the box.
export function NameChips({
  label,
  names,
  selected,
  suggestionsFor,
  onToggle,
  onAdd,
}: {
  // What the names are, which each chip's accessibility label starts with.
  label: string
  names: readonly string[]
  selected: readonly string[]
  suggestionsFor: (typed: string) => readonly string[]
  onToggle: (name: string) => void
  onAdd: (typed: string) => void
}) {
  const c = useTheme()
  // The text box's text while it stands in for "+".
  const [typed, setTyped] = useState<string | null>(null)
  const close = () => setTyped(null)
  const add = (name: string) => {
    onAdd(name)
    close()
  }
  const toggle = (name: string) => {
    onToggle(name)
    close()
  }
  const suggestions = typed === null ? [] : suggestionsFor(typed)

  return (
    <View style={styles.block}>
      <ChipRow>
        {names.map((name) => (
          <ChipBody
            key={name}
            label={name}
            color={c.controlAccent}
            accessibilityLabel={`${label} ${name}`}
            accessibilityState={{ selected: isNameSelected(selected, name) }}
            onPress={() => toggle(name)}
          />
        ))}
        {typed === null ? (
          <ChipBody
            label="+"
            color={c.controlAccent}
            accessibilityLabel="Add a name"
            accessibilityState={{ selected: false }}
            onPress={() => setTyped('')}
          />
        ) : (
          <TextInput
            accessibilityLabel="New name"
            autoFocus
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={() => add(typed)}
            onBlur={close}
            placeholder="Name"
            placeholderTextColor={c.onSurfaceVariant}
            style={[styles.box, { color: c.onSurface, borderColor: c.controlAccent }]}
          />
        )}
      </ChipRow>
      {suggestions.length > 0 && <Suggestions names={suggestions} onPick={add} />}
    </View>
  )
}

// The names suggested under the open box, mounted while there is one, asking the form for their room.
function Suggestions({ names, onPick }: { names: readonly string[]; onPick: (name: string) => void }) {
  const c = useTheme()
  const [height, setHeight] = useState(0)
  useRoomUnderFocusedBox(BLOCK_GAP + height)
  return (
    <View onLayout={(event) => setHeight(event.nativeEvent.layout.height)}>
      <ChipRow>
        {names.map((name) => (
          <ChipBody
            key={name}
            label={name}
            color={c.onSurfaceVariant}
            accessibilityLabel={`Suggested ${name}`}
            accessibilityState={{ selected: false }}
            onPress={() => onPick(name)}
          />
        ))}
      </ChipRow>
    </View>
  )
}

const BLOCK_GAP = 8

const styles = StyleSheet.create({
  block: { gap: BLOCK_GAP },
  box: { ...CHIP_OUTLINE, minWidth: 140, paddingVertical: 8, paddingHorizontal: 12, fontSize: 16 },
})
