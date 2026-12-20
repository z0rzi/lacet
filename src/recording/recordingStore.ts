import { create } from 'zustand'
import type { LiveTrackPoint, RecordingSession, TrackPoint } from '../data/activities/types'
import type { InterruptionGap } from './interruption'
import { recordingPhase, type RecordingPhase } from './recordingPhase'

export type CaptureFault = 'start-failed' | 'permission-missing'

export type StreamStatus =
  // No start is known to be live.
  | { kind: 'stopped' }
  // A start resolved with a provider available before and after it, so its request is live.
  | { kind: 'live' }
  // Capture is known not to be running while the session records, and why.
  | { kind: 'faulted'; fault: CaptureFault }

// What this process has observed about capture. None of it survives a restart: a new process must
// observe again before it can claim anything. A live request survives location being switched off
// and back on — the same request is registered before and after — so locationAvailable is a fact
// distinct from the stream, not folded into it.
interface StreamState {
  // Whether a location provider was available when last checked; null until checked.
  locationAvailable: boolean | null
  stream: StreamStatus
}

interface RecordingStore extends StreamState {
  // In-memory reflection of the durable recording_sessions row; set from it on every transition.
  session: RecordingSession | null
  // Flat, segment-tagged points mirroring the recording_points rows. Segments are the distinct
  // `segment` values, grouped in one place for rendering and metrics (selectLiveSegments).
  livePoints: LiveTrackPoint[]
  // Launch handling has decided what the durable session means for this process.
  resumeSettled: boolean
  // A gap left by a dead process, waiting to be announced once the map is on screen.
  interruption: InterruptionGap | null
  beginSession: (session: RecordingSession) => void
  hydrate: (session: RecordingSession, points: LiveTrackPoint[]) => void
  setSession: (session: RecordingSession) => void
  appendLivePoints: (segment: number, points: TrackPoint[]) => void
  setStreamState: (state: Partial<StreamState>) => void
  markResumeSettled: () => void
  announceInterruption: (gap: InterruptionGap) => void
  clearInterruption: () => void
  reset: () => void
}

const CLEARED_STREAM: StreamState = { locationAvailable: null, stream: { kind: 'stopped' } }

export const useRecordingStore = create<RecordingStore>((set) => ({
  session: null,
  livePoints: [],
  ...CLEARED_STREAM,
  resumeSettled: false,
  interruption: null,
  beginSession: (session) => set({ session, livePoints: [], ...CLEARED_STREAM }),
  hydrate: (session, points) => set({ session, livePoints: points, ...CLEARED_STREAM }),
  setSession: (session) => set({ session }),
  appendLivePoints: (segment, points) =>
    set((s) =>
      points.length === 0
        ? {}
        : { livePoints: [...s.livePoints, ...points.map((p) => ({ ...p, segment }))] },
    ),
  setStreamState: (state) => set(state),
  markResumeSettled: () => set({ resumeSettled: true }),
  announceInterruption: (gap) => set({ interruption: gap }),
  clearInterruption: () => set({ interruption: null }),
  reset: () => set({ session: null, livePoints: [], interruption: null, ...CLEARED_STREAM }),
}))

const NO_COMPANY: readonly string[] = []

// The company of the running session; empty with no session. Each write of the session holds a new
// array of the same names: an effect that depends on them reads it through useShallow.
export const selectCompany = (s: RecordingStore): readonly string[] => s.session?.company ?? NO_COMPANY

export function currentRecordingPhase(): RecordingPhase {
  return recordingPhase(useRecordingStore.getState().session)
}
