import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { logEvent } from '../log'
import { launchDecided, useMapStore, type LaunchMount } from '../store/mapStore'
import { MapTokens } from '../theme/tokens'
import { useMapCapabilities } from './provider'
import { launchCamera, launchCameraDetail, type LaunchCamera } from './launchCamera'
import { hydrationGate } from './hydrationGate'

// Renders its children only once this mount's launch camera is decided, so the map mounts with the
// camera it starts on instead of the provider's whole-earth default. Each mount of the app's UI
// decides, a relaunch onto a live JS runtime included, from the follow state and last camera the
// store holds then. The first decision of a runtime waits on the map store's hydration, bounded so a
// storage that fails or never answers cannot hold the app: then the launch follows on the defaults.
// A later one decides from the runtime's own state, whatever became of the hydration.
export function MapLaunchGate({ children }: { children: ReactNode }) {
  const { minZoom, maxZoom } = useMapCapabilities()
  const hydrated = useSyncExternalStore(useMapStore.persist.onFinishHydration, useMapStore.persist.hasHydrated)
  const hydrationError = useMapStore((s) => s.hydrationError)
  const [mount] = useState<LaunchMount>(() => Symbol('launch mount'))
  const decided = useMapStore((s) => s.launchMount === mount)
  const runtimeDecided = useMapStore(launchDecided)
  // Once this mount has decided it never decides again, even when a later mount's decision takes
  // the store over while this one is still mounted.
  const decidedOnce = useRef(false)
  const [timedOut, setTimedOut] = useState(false)
  const gate = hydrationGate({ hydrated, failed: hydrationError != null, timedOut, runtimeDecided })

  useEffect(() => {
    if (runtimeDecided) return
    const id = setTimeout(() => setTimedOut(true), MapTokens.hydrationBoundMs)
    return () => clearTimeout(id)
  }, [runtimeDecided])

  useEffect(() => {
    if (gate === 'wait' || decidedOnce.current) return
    decidedOnce.current = true
    const { followMode, lastCamera, restoreCamera, startFollow } = useMapStore.getState()
    let launch: LaunchCamera
    if (gate === 'hydrated' || gate === 'runtime') {
      launch = launchCamera(followMode, lastCamera, { minZoom, maxZoom })
      if (launch.kind === 'follow' && launch.invalid) {
        logEvent('warn', 'map', 'persisted launch camera ignored', { reason: launch.invalid })
      }
    } else {
      if (gate === 'failed') {
        logEvent('warn', 'map', 'map store hydration failed, launch follows', { errorClass: hydrationError })
      } else {
        logEvent('warn', 'map', 'map store hydration timed out, launch follows', { boundMs: MapTokens.hydrationBoundMs })
      }
      launch = { kind: 'follow', mode: 'position' }
    }
    logEvent('info', 'map', 'launch camera', launchCameraDetail(launch))
    if (launch.kind === 'restore') restoreCamera(mount, launch.camera)
    else startFollow(mount, launch.mode, launch.from)
  }, [gate, mount, hydrationError, minZoom, maxZoom])

  return decided ? children : null
}
