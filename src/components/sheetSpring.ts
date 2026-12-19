import type { WithSpringConfig } from 'react-native-reanimated'

// How every sheet moves: gorhom's iOS default. Its Android default is a timing, which Reanimated can
// step with a frame earlier than its start, throwing the sheet away from where it is going.
export const SHEET_SPRING: WithSpringConfig = {
  damping: 500,
  stiffness: 1000,
  mass: 3,
  overshootClamping: true,
  // Ends the move once what is left of it is under a pixel: back on a modal sheet and its onDismiss
  // wait for the end, which Reanimated's default puts some 150 ms later.
  energyThreshold: 1e-6,
}
