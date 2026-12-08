import { useMemo } from 'react'
import { useRecordingStore } from './recordingStore'
import { personalFactor } from './personalFactor'
import { useLiveSegments } from './useLiveSegments'

// The personal factor of the recording in progress: the store's history factor blended with the
// recorded track; none for a sport with no starting factor.
export function usePersonalFactor(): number | null {
  const history = useRecordingStore((s) => s.historyFactor)
  const live = useLiveSegments()
  return useMemo(() => personalFactor(history, live), [history, live])
}
