interface HydrationSignals {
  // The store library reported a completed hydration.
  hydrated: boolean
  // The store library reported a hydration error.
  failed: boolean
  // The bounded wait has passed.
  timedOut: boolean
  // A launch camera was already decided in this JS runtime, by an earlier mount of the app's UI.
  runtimeDecided: boolean
}

type HydrationGate = 'wait' | 'hydrated' | 'failed' | 'timed-out' | 'runtime'

// Whether the map may mount: once the map store has hydrated, or, so a broken storage never holds
// the app, as soon as hydration fails or the bounded wait passes. A hydration that did complete
// wins over the bound, so the launch reads the restored state whenever it has it. A runtime that
// already decided a launch holds the session's own state, which outranks whatever hydration did.
export function hydrationGate({ hydrated, failed, timedOut, runtimeDecided }: HydrationSignals): HydrationGate {
  if (runtimeDecided) return 'runtime'
  if (hydrated) return 'hydrated'
  if (failed) return 'failed'
  if (timedOut) return 'timed-out'
  return 'wait'
}
