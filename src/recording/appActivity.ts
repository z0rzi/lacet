import { useSyncExternalStore } from 'react'
import { AppState } from 'react-native'

export function isAppActive(): boolean {
  return AppState.currentState === 'active'
}

// Resolves once the app is in the foreground. A system dialog that just closed can leave the native
// side still backgrounded for a moment, and a location start issued then is refused.
export function whenAppActive(): Promise<void> {
  if (isAppActive()) return Promise.resolve()
  return new Promise((resolve) => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return
      subscription.remove()
      resolve()
    })
  })
}

function subscribeToAppState(onChange: () => void): () => void {
  const subscription = AppState.addEventListener('change', onChange)
  return () => subscription.remove()
}

// Calls the listener on each change of the app's state that leaves it not active; answers the call
// that stops listening.
export function onAppLeavesForeground(listener: () => void): () => void {
  const subscription = AppState.addEventListener('change', (state) => {
    if (state !== 'active') listener()
  })
  return () => subscription.remove()
}

// Calls the listener each time the app is opened: now when it is in front already, then at each change of
// its state to active; answers the call that stops listening.
export function onAppOpened(listener: () => void): () => void {
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') listener()
  })
  if (isAppActive()) listener()
  return () => subscription.remove()
}

export function useAppActive(): boolean {
  return useSyncExternalStore(subscribeToAppState, isAppActive)
}
