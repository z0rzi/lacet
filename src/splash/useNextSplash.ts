import { useEffect, useRef } from 'react'
import { isAppActive, onAppLeavesForeground } from '../recording/appActivity'
import { useRecordingStore } from '../recording/recordingStore'
import { readinessHeldBack } from './heldReadiness'
import { chooseNextSplash, dropPreparedSplash, rechooseNextSplash } from './splash'

// How long after the app is ready its launch is taken to be over. The splash leaves and the map draws in
// well under 1 s on the owner's phone; on a slower one the choice only shares its time with them.
const LAUNCH_LASTS_MS = 3000

// Chooses the next launch's splash at each launch, once the resume and the launch are over so that it
// takes no time from the map, or as the app is left when that comes first; and again as a recording
// starts or ends. Mounted once the app is ready.
export function useNextSplash(): void {
  const settled = useRecordingStore((s) => s.resumeSettled)
  const settledAtMount = useRef(settled)
  useEffect(dropPreparedSplash, [])
  useEffect(() => {
    if (!settled) return
    const timer = setTimeout(chooseOnce, readinessHeldBack() + LAUNCH_LASTS_MS)
    const stopWatching = onAppLeavesForeground(chooseOnce)
    function cancel() {
      clearTimeout(timer)
      stopWatching()
    }
    function chooseOnce() {
      cancel()
      void chooseNextSplash()
    }
    const unsubscribe = useRecordingStore.subscribe((now, before) => {
      if ((now.session === null) !== (before.session === null)) void rechooseNextSplash()
    })
    // Left before the resume was over: Android holds the timers of an app that is not in front. Mounted
    // onto a live JavaScript runtime, the app may only not be in front yet.
    if (!settledAtMount.current && !isAppActive()) chooseOnce()
    return () => {
      cancel()
      unsubscribe()
    }
  }, [settled])
}
