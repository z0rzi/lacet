import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { CHIP_OUTLINE, ChipBody } from '../components/ChipBody'
import { ChipRow } from '../components/ChipRow'
import { useRoomUnderFocusedBox } from '../components/form'
import { TextBox } from '../components/TextBox'
import { useTheme } from '../theme/useTheme'
import { isNameSelected } from './selection'

// Names to tap as chips, then "+", which turns into a text box in place: Enter, or a tap on a name
// suggested under it, adds the typed name. The box turns back into "+" then, and when it is left
// for another chip or another field, its text dropped. Whether the box is open is the holder's, so
// that a form opens one box at a time. A form keeps the suggestions above the keyboard with the box.
// A long-press on a chip asks for its rename, where the holder takes one.
export function NameChips({
  label,
  noun,
  inSheet = false,
  names,
  selected,
  suggestionsFor,
  onToggle,
  onAdd,
  onRename,
  open,
  onOpen,
  onClose,
}: {
  // What the names are, which each chip's accessibility label starts with.
  label: string
  // What one name is, lower-case, which "+" and its box are labelled by: "companion".
  noun: string
  inSheet?: boolean
  names: readonly string[]
  selected: readonly string[]
  suggestionsFor: (typed: string) => readonly string[]
  onToggle: (name: string) => void
  onAdd: (typed: string) => void
  onRename?: (name: string) => void
  // Whether the text box stands in for "+".
  open: boolean
  onOpen: () => void
  onClose: () => void
}) {
  const c = useTheme()
  const [typed, setTyped] = useState('')
  const openBox = () => {
    setTyped('')
    onOpen()
  }
  const add = (name: string) => {
    onAdd(name)
    onClose()
  }
  const toggle = (name: string) => {
    onToggle(name)
    onClose()
  }
  const longPress = (name: string) =>
    onRename && {
      label: 'Rename',
      onLongPress: () => {
        onRename(name)
        onClose()
      },
    }
  const suggestions = open ? suggestionsFor(typed) : []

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
            longPress={longPress(name)}
          />
        ))}
        {open ? (
          <TextBox
            inSheet={inSheet}
            accessibilityLabel={`New ${noun}`}
            autoFocus
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={() => add(typed)}
            onBlur={onClose}
            placeholder="Name"
            placeholderTextColor={c.onSurfaceVariant}
            style={[styles.box, { color: c.onSurface, borderColor: c.controlAccent }]}
          />
        ) : (
          <ChipBody
            label="+"
            color={c.controlAccent}
            accessibilityLabel={`Add a ${noun}`}
            accessibilityState={{ selected: false }}
            onPress={openBox}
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
