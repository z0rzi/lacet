import { requireNativeModule, type EventSubscription } from 'expo-modules-core'

type CheckHooksModule = {
  hookFolder(): string | null
  pluggedIn(): boolean | null
  stopMockPosition(): boolean
  reply(id: string, data: string): void
  keepReadinessHold(ms: number): void
  takeReadinessHold(): number
  addListener(
    event: 'onCheckHook',
    listener: (payload: { id: string; hook: string; args: string }) => void,
  ): EventSubscription
}

const CheckHooks = requireNativeModule<CheckHooksModule>('CheckHooks')

// The app's folder on shared storage, which adb reads and writes; null while storage is unmounted.
export function hookFolder(): string | null {
  return CheckHooks.hookFolder()
}

// Whether the phone is on a charger or a computer; null when Android does not say.
export function pluggedIn(): boolean | null {
  return CheckHooks.pluggedIn()
}

// Puts the phone back on real GPS: stops the Appium Settings service a device check fakes the position
// with, which goes on with no computer attached. False when none runs, or Android does not show it.
export function stopMockPosition(): boolean {
  return CheckHooks.stopMockPosition()
}

// How long the next launch's readiness is held back, in ms, kept across the app's death; 0 for none.
export function keepReadinessHold(ms: number): void {
  CheckHooks.keepReadinessHold(ms)
}

// The hold kept for this launch, or 0, used up by the read. Synchronous: a launch waits for no storage.
export function takeReadinessHold(): number {
  return CheckHooks.takeReadinessHold()
}

// The receiver is registered while a listener is added and unregistered once none is left. Each
// request is answered once, through `reply`, within the receiver's deadline.
export function addCheckHookListener(
  listener: (request: { hook: string; args: string }, reply: (data: string) => void) => void,
): EventSubscription {
  return CheckHooks.addListener('onCheckHook', ({ id, hook, args }) =>
    listener({ hook, args }, (data) => CheckHooks.reply(id, data)),
  )
}
