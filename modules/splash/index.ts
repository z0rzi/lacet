import { requireOptionalNativeModule } from 'expo-modules-core'

type SplashModule = {
  setFadeRelease(ms: number): void
  setNextSplashStill(still: boolean): Promise<void>
}

const Splash = requireOptionalNativeModule<SplashModule>('Splash')

export const splashModuleMissing = Splash === null

function splashModule(): SplashModule {
  if (Splash === null) throw new Error('the splash module is missing')
  return Splash
}

// The moment of the launch animation the splash's fade waits for, in ms at the phone's normal animation
// speed; 0 to wait for nothing. Said before the splash is hidden; one still waiting takes a later word
// too.
export function setFadeRelease(ms: number): void {
  splashModule().setFadeRelease(ms)
}

// Whether the next launches show the still lace, or the splash the build declares. Android keeps the
// choice until the next one. It rejects when no activity is there to choose, or the theme is missing.
export async function setNextSplashStill(still: boolean): Promise<void> {
  await splashModule().setNextSplashStill(still)
}
