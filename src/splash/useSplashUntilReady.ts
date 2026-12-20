import { useEffect } from 'react'
import { launchDecided, useMapStore } from '../store/mapStore'
import { readinessHeldBack } from './heldReadiness'
import { fadeAtOnceIfRecording, hideSplash } from './splash'

function letSplashGo(): void {
  hideSplash()
  void fadeAtOnceIfRecording()
}

// Lets the splash go once the app may be shown: when the map can mount on its launch camera, so that a
// restored camera never shows the globe first, or when the database failed. It goes in the same turn of
// JavaScript: whatever is put off here waits behind the map's mounting.
export function useSplashUntilReady(databaseFailed: boolean): void {
  const launchResolved = useMapStore(launchDecided)
  useEffect(() => {
    if (databaseFailed) {
      hideSplash()
      return
    }
    if (!launchResolved) return
    const heldMs = readinessHeldBack()
    if (heldMs === 0) {
      letSplashGo()
      return
    }
    const timer = setTimeout(letSplashGo, heldMs)
    return () => clearTimeout(timer)
  }, [databaseFailed, launchResolved])
}
