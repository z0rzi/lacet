import { Alert, type AlertButton } from 'react-native'
import { act } from 'react-test-renderer'

// The last Alert shown, `Alert.alert` being a mock.
export function lastAlert() {
  const [title, message, buttons] = jest.mocked(Alert.alert).mock.lastCall as [string, string, AlertButton[]]
  return { title, message, button: (text: string) => buttons.find((b) => b.text === text)! }
}

// A tap on one of its buttons, by its text.
export const choose = (text: string) => act(async () => lastAlert().button(text).onPress?.())
