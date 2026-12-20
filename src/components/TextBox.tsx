import { TextInput, type TextInputProps } from 'react-native'
import { BottomSheetTextInput } from '@gorhom/bottom-sheet'

// A text input, its look its holder's. In a bottom sheet, the sheet's own input, which the sheet moves
// above the keyboard.
export function TextBox({ inSheet, ...props }: TextInputProps & { inSheet: boolean }) {
  const Input = inSheet ? BottomSheetTextInput : TextInput
  return <Input {...props} />
}
