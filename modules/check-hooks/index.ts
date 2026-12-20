import { requireNativeModule, type EventSubscription } from 'expo-modules-core'

type CheckHooksModule = {
  hookFolder(): string | null
  pluggedIn(): boolean | null
  stopMockPosition(): boolean
  reply(id: string, data: string): void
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

// The receiver is registered while a listener is added and unregistered once none is left. Each
// request is answered once, through `reply`, within the receiver's deadline.
export function addCheckHookListener(
  listener: (request: { hook: string; args: string }, reply: (data: string) => void) => void,
): EventSubscription {
  return CheckHooks.addListener('onCheckHook', ({ id, hook, args }) =>
    listener({ hook, args }, (data) => CheckHooks.reply(id, data)),
  )
}
