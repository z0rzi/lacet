import { LAUNCH_RELEASE_MS } from '../lace/release'
import type { RecordingPhase } from '../recording/recordingPhase'

// The splashes a launch can show: the launch animation, or the still lace.
export type Splash = 'normal' | 'still'

// Whether a recording is live, paused included.
const isLive = (phase: RecordingPhase): boolean => phase !== 'idle'

// The splash is up before any of the app's code runs, so each launch's is chosen ahead of it. With a
// recording live the map comes at once, behind a lace that does not move.
export function splashFor(phase: RecordingPhase): Splash {
  return isLive(phase) ? 'still' : 'normal'
}

// What the splash's fade waits for, in ms of the launch animation: its release, or nothing with a
// recording live, whichever splash shows.
export function fadeReleaseFor(phase: RecordingPhase): number {
  return isLive(phase) ? 0 : LAUNCH_RELEASE_MS
}
