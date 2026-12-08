import React, { useCallback, useMemo, useRef } from 'react'
import { StyleSheet } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { runOnJS, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated'
import Svg, { Circle } from 'react-native-svg'
import { useTheme } from '../theme/useTheme'
import { MapTokens } from '../theme/tokens'
import { useRecordingStore } from '../recording/recordingStore'
import { recordingPhase } from '../recording/recordingPhase'
import { pauseRecording } from '../recording/recordingController'
import { useStartSheet } from '../recording/useStartSheet'
import { SportSheet } from '../recording/SportSheet'
import { showToast } from '../components/toast'
import { actionThrew } from '../recording/actionThrew'
import { ControlButton, controlSurfaceStyle } from '../components/ControlButton'
import { PlayIcon } from '../assets/icons/play'
import { PauseIcon } from '../assets/icons/pause'

const AnimatedCircle = Animated.createAnimatedComponent(Circle)

const SIZE = MapTokens.recordButtonSize
const RING = MapTokens.recordRingWidth
const R = (SIZE - RING) / 2
const CENTER = SIZE / 2
const CIRCUMFERENCE = 2 * Math.PI * R
// The button takes touches from a larger area, and jumps larger while pressed so the press
// registers visibly past the thumb covering it (the ring shows hold progress).
const HITSLOP = 10
const HOLD_SCALE = 0.25

export function RecordButton({ animatedBottom }: { animatedBottom: SharedValue<number> }) {
  const c = useTheme()
  const phase = useRecordingStore((s) => recordingPhase(s.session))
  const resumeSettled = useRecordingStore((s) => s.resumeSettled)
  const progress = useSharedValue(0)
  const pressScale = useSharedValue(0)
  const pausedRef = useRef(false)

  const { onPlay, sheet } = useStartSheet()

  const doPause = useCallback(async () => {
    pausedRef.current = true
    try {
      await pauseRecording()
    } catch (error) {
      actionThrew('pause recording threw', 'Could not pause recording', error)
    }
  }, [])

  // A press that ends before the hold completes never paused — hint that pausing needs a hold.
  const onRelease = useCallback(() => {
    if (!pausedRef.current) showToast('Hold to pause')
    pausedRef.current = false
  }, [])

  /* eslint-disable react-hooks/immutability, react-hooks/refs -- pressScale/progress shared values
     and pausedRef (via doPause/onRelease) are mutated/read only inside the deferred gesture
     callbacks, which run at gesture time, never during render. Idiomatic reanimated + RNGH
     useMemo pattern; the compiler can't see the deferral through the builder. */
  const hold = useMemo(
    () =>
      Gesture.LongPress()
        .minDuration(MapTokens.holdToStopMs)
        .hitSlop(HITSLOP)
        .onBegin(() => {
          pressScale.value = withTiming(1, { duration: 120 })
          progress.value = withTiming(1, { duration: MapTokens.holdToStopMs })
        })
        .onStart(() => {
          runOnJS(doPause)()
        })
        .onFinalize(() => {
          pressScale.value = withTiming(0, { duration: 150 })
          progress.value = withTiming(0, { duration: 150 })
          runOnJS(onRelease)()
        }),
    [doPause, onRelease, progress, pressScale],
  )
  /* eslint-enable react-hooks/immutability, react-hooks/refs */

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - progress.value),
  }))

  const anchorStyle = useAnimatedStyle(() => ({
    bottom: animatedBottom.value,
  }))

  const holdScaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pressScale.value * HOLD_SCALE }],
  }))

  // Until launch handling settles, a recording may exist that the store has not loaded; Record would
  // open the save screen over it.
  if (!resumeSettled) return null

  return (
    <Animated.View style={[styles.anchor, { left: MapTokens.overlayPadding }, anchorStyle]}>
      {phase === 'recording' ? (
        <GestureDetector gesture={hold}>
          <Animated.View
            accessibilityLabel="Pause recording (press and hold)"
            style={[recordSurface, { backgroundColor: c.controlSurface }, holdScaleStyle]}
          >
            <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
              <AnimatedCircle
                cx={CENTER}
                cy={CENTER}
                r={R}
                stroke={c.recordingLine}
                strokeWidth={RING}
                fill="none"
                strokeDasharray={CIRCUMFERENCE}
                animatedProps={ringProps}
                strokeLinecap="round"
                transform={`rotate(-90 ${CENTER} ${CENTER})`}
              />
            </Svg>
            <PauseIcon size={MapTokens.recordIconSize} color={c.recordingLine} />
          </Animated.View>
        </GestureDetector>
      ) : (
        <ControlButton accessibilityLabel="Start recording" onPress={onPlay} size={SIZE}>
          <PlayIcon size={MapTokens.recordIconSize} color={c.recordingLine} />
        </ControlButton>
      )}
      <SportSheet {...sheet} />
    </Animated.View>
  )
}

const recordSurface = controlSurfaceStyle(SIZE)

const styles = StyleSheet.create({
  anchor: { position: 'absolute' },
})
