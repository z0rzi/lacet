import { useIsFocused } from 'expo-router'
import { useAppActive } from '../recording/appActivity'

// Whether the Map is on the phone's screen: it stays mounted under the pushed screens and while the
// app is in the background.
export function useMapVisible(): boolean {
  const focused = useIsFocused()
  const active = useAppActive()
  return focused && active
}
