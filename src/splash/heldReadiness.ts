let heldMs = 0

// Keeps the splash up for a time, in ms, once the app may be shown: a check hook's slow start. Returns
// what ends the request, for the app's UI to call as it unmounts.
export function holdReadinessBack(ms: number): () => void {
  heldMs = ms
  return () => {
    heldMs = 0
  }
}

// A number at hand, so that a launch nothing holds back waits for no promise.
export const readinessHeldBack = (): number => heldMs
