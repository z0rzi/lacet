import { createContext, ReactNode, useContext, useEffect, useState } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { BottomSheetTextInput } from '@gorhom/bottom-sheet'
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller'
import { useTheme } from '../theme/useTheme'
import { ControlTokens } from '../theme/tokens'
import { ProgressFill } from './ProgressFill'

// Breathing room between the focused field and the top of the keyboard.
const KEYBOARD_GAP = 16

// Asks for the height a field shows under its focused box, which the form keeps above the keyboard
// with it.
const AskRoomUnderFocusedBox = createContext<(height: number) => void>(() => {})

// KeyboardAwareScrollView rather than KeyboardAvoidingView: the latter is inert on Android under
// edge-to-edge, where the window no longer resizes for the IME, leaving a focused field covered
// with nothing to scroll. It keeps the focused box's caret above the keyboard, and with it what
// the field shows under the box.
export function FormScreen({ children }: { children: ReactNode }) {
  const c = useTheme()
  const [roomUnder, setRoomUnder] = useState(0)
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <KeyboardAwareScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        bottomOffset={KEYBOARD_GAP + roomUnder}
      >
        <AskRoomUnderFocusedBox.Provider value={setRoomUnder}>{children}</AskRoomUnderFocusedBox.Provider>
      </KeyboardAwareScrollView>
    </View>
  )
}

// Asks the form around it to keep `height` under the focused box above the keyboard, while the
// caller is mounted. One box has the focus at a time, so one caller asks at a time. Outside a form,
// nothing.
export function useRoomUnderFocusedBox(height: number) {
  const setRoomUnder = useContext(AskRoomUnderFocusedBox)
  useEffect(() => {
    setRoomUnder(height)
    return () => setRoomUnder(0)
  }, [setRoomUnder, height])
}

export function FormField({ label, children }: { label: string; children: ReactNode }) {
  const c = useTheme()
  return (
    // The wrapper repeats the scroll content gap so pairing a label with its
    // control does not tighten the spacing the flat layout had.
    <View style={styles.field}>
      <Text style={[styles.label, { color: c.onSurface }]}>{label}</Text>
      {children}
    </View>
  )
}

// In a bottom sheet, the sheet's own input, which the sheet moves above the keyboard.
export function FormTextInput({
  value,
  onChangeText,
  placeholder,
  multiline,
  inSheet = false,
  accessibilityLabel,
  onSubmitEditing,
}: {
  value: string
  onChangeText: (text: string) => void
  placeholder: string
  multiline?: boolean
  inSheet?: boolean
  accessibilityLabel?: string
  onSubmitEditing?: () => void
}) {
  const c = useTheme()
  const Input = inSheet ? BottomSheetTextInput : TextInput
  return (
    <Input
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={c.onSurfaceVariant}
      multiline={multiline}
      accessibilityLabel={accessibilityLabel}
      onSubmitEditing={onSubmitEditing}
      style={[styles.input, multiline && styles.multiline, { color: c.onSurface, borderColor: c.panelDivider }]}
    />
  )
}

export function SubmitButton({
  label,
  busy,
  disabled,
  onPress,
  accessibilityLabel,
  progress,
}: {
  label: string
  busy: boolean
  disabled: boolean
  onPress: () => void
  accessibilityLabel: string
  // Fills the button's background from the left, 0 to 1.
  progress?: number
}) {
  const c = useTheme()
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={onPress}
      style={[styles.save, { backgroundColor: c.controlAccent, opacity: disabled ? ControlTokens.disabledOpacity : 1 }]}
    >
      {progress !== undefined && <ProgressFill progress={progress} color={c.controlAccentProgress} />}
      {busy ? <ActivityIndicator color={c.onControlAccent} /> : <Text style={[styles.saveLabel, { color: c.onControlAccent }]}>{label}</Text>}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 12 },
  field: { gap: 12 },
  label: { fontSize: 14, fontWeight: '600', marginTop: 4 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, fontSize: 16 },
  multiline: { minHeight: 90, textAlignVertical: 'top' },
  save: { marginTop: 12, borderRadius: 12, paddingVertical: 16, alignItems: 'center', overflow: 'hidden' },
  saveLabel: { fontSize: 16, fontWeight: '700' },
})
