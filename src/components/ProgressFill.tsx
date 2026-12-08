import { useEffect } from 'react'
import { StyleSheet } from 'react-native'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated'

// Each change of the progress eases over this time, so a progress updated up to ten times a second
// moves smoothly.
const STEP_MS = 100

// A fill from the left edge of its holder, as wide as the progress (0 to 1); its holder clips it.
export function ProgressFill({ progress, color }: { progress: number; color: string }) {
  const width = useSharedValue(progress)
  useEffect(() => {
    width.set(withTiming(progress, { duration: STEP_MS, easing: Easing.linear }))
  }, [progress, width])
  const style = useAnimatedStyle(() => ({ width: `${width.get() * 100}%` }))
  return <Animated.View pointerEvents="none" style={[styles.fill, { backgroundColor: color }, style]} />
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
})
