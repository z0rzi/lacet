import { TextInput } from 'react-native'
import { act, type ReactTestRenderer } from 'react-test-renderer'

const DAY = 86_400_000

// A names field's chips where they are asked, by the field's label and what one of its names is called.
export function namesField(label: string, noun: string) {
  // The pressables labelled as a chip of the names, or as "+", in the order they show.
  const nameChips = (root: ReactTestRenderer) =>
    root.root.findAll(
      (node) =>
        typeof node.type !== 'string' &&
        node.props.onPress !== undefined &&
        (String(node.props.accessibilityLabel).startsWith(`${label} `) || node.props.accessibilityLabel === `Add a ${noun}`),
      { deep: false },
    )

  const chipLabels = (root: ReactTestRenderer) => nameChips(root).map((chip) => chip.props.accessibilityLabel)

  const selectedNames = (root: ReactTestRenderer) =>
    nameChips(root).filter((chip) => chip.props.accessibilityState.selected).map((chip) => chip.props.accessibilityLabel)

  const tapChip = (root: ReactTestRenderer, chipLabel: string) =>
    act(() => {
      nameChips(root).find((chip) => chip.props.accessibilityLabel === chipLabel)!.props.onPress()
    })

  const newNameBox = (root: ReactTestRenderer) =>
    root.root.findAllByType(TextInput).find((box) => box.props.accessibilityLabel === `New ${noun}`)

  function typeAndEnter(root: ReactTestRenderer, typed: string) {
    tapChip(root, `Add a ${noun}`)
    act(() => {
      newNameBox(root)!.props.onChangeText(typed)
    })
    act(() => {
      newNameBox(root)!.props.onSubmitEditing({ nativeEvent: { text: typed } })
    })
  }

  return { chipLabels, selectedNames, tapChip, newNameBox, typeAndEnter }
}

// A known name, used on an activity each number of days ago.
export const known = (id: number, name: string, ...daysAgo: number[]) => ({
  id,
  name,
  activityStarts: daysAgo.map((days) => Date.now() - days * DAY),
})
