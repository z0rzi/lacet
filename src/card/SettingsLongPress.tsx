import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'

// Opens the settings of the feature the section being drawn comes from: none for a section of no feature.
export const OpenSettingsContext = createContext<(() => void) | null>(null)

// What a feature's section wraps the content it draws in, and never an empty state that is nothing, so
// that it takes no room then: a long-press on it opens the feature's settings. A finger that moves gives
// it up to the scrub, the card's pull or the scroll. Once it opens them the finger still down can neither
// scrub nor pull the card left behind.
export function SettingsLongPress({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const open = useContext(OpenSettingsContext)
  const longPress = useMemo(
    () =>
      Gesture.LongPress()
        .enabled(open !== null)
        .onStart(() => open?.())
        .runOnJS(true),
    [open],
  )
  return (
    <GestureDetector gesture={longPress}>
      <View style={style}>{children}</View>
    </GestureDetector>
  )
}
