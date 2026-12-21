import { useRef, useState, type ReactNode } from 'react'

interface Shared<T> {
  value: T
  modify: (change?: (value: T) => T) => void
}

const shared = <T>(value: T): Shared<T> => ({
  value,
  modify(change) {
    if (change) this.value = change(this.value)
  },
})

// Reanimated with its two threads made one: shared values hold what is written to them, derived ones are
// read afresh, and animations are over at once. Reanimated's own mock keeps neither. No reaction runs, so
// nothing is laid out: a test states where the rows are.
export const oneThreadReanimated = () => ({
  ...jest.requireActual('react-native-reanimated/mock'),
  __esModule: true,
  makeMutable: shared,
  useDerivedValue: <T>(read: () => T) => {
    const latest = useRef(read)
    latest.current = read
    return useState(() => ({
      get value() {
        return latest.current()
      },
    }))[0]
  },
  useAnimatedRef: () => useState(() => Object.assign(() => null, { current: null }))[0],
  useAnimatedReaction: () => {},
  useAnimatedStyle: () => ({}),
  useFrameCallback: () => ({ setActive: () => {} }),
  isSharedValue: () => false,
  isWorkletFunction: () => false,
  measure: () => null,
  withTiming: <T>(value: T) => value,
  LayoutAnimationConfig: ({ children }: { children: ReactNode }) => children,
})
