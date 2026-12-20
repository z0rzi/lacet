import * as ExpoSplash from 'expo-splash-screen'
import { setFadeRelease, setNextSplashStill, splashModuleMissing } from '../../modules/splash'
import { errorClass, logEvent } from '../log'
import { fadeReleaseFor, splashFor, type Splash } from './nextSplash'
import { recordingNow } from './recordingNow'

const LAUNCH_RELEASE = fadeReleaseFor('idle')

// Whether this launch has already logged that the fade could not be told its release.
let refusalLogged = false
// Whether the next launch's splash was prepared, so that the app's own choice leaves it.
let prepared = false

// Keeps the splash up until hideSplash. Not awaited: if holding fails, the splash hides on its own and
// the cost is a frame of the globe before the launch camera.
export function holdSplash(): void {
  void ExpoSplash.preventAutoHideAsync()
}

function tellFade(releaseMs: number): void {
  try {
    setFadeRelease(releaseMs)
  } catch (error) {
    if (!refusalLogged) logEvent('warn', 'launch', 'the splash could not be told what to wait for', { errorClass: errorClass(error) })
    refusalLogged = true
  }
}

// Lets the app show, the splash fading into it from the release of the launch animation, or at once when
// that is past. It reads nothing, so the splash goes in the turn that calls it. Without our native module
// Expo's own fade plays, which never waits.
export function hideSplash(): void {
  refusalLogged = false
  tellFade(LAUNCH_RELEASE)
  ExpoSplash.hide()
}

// Corrects what hideSplash said when a recording is live: the fade waits for nothing. Asked once the
// splash is let go: one still waiting takes the answer and leaves. An unreadable recording only costs
// that wait. A missing module is logged once, by hideSplash.
export async function fadeAtOnceIfRecording(): Promise<void> {
  if (splashModuleMissing) return
  try {
    const release = fadeReleaseFor(await recordingNow())
    if (release !== LAUNCH_RELEASE) tellFade(release)
  } catch (error) {
    logEvent('warn', 'launch', 'reading the recording for the splash failed', { errorClass: errorClass(error) })
  }
}

const setNextSplash = (splash: Splash): Promise<void> => setNextSplashStill(splash === 'still')

// Gives the next launch a splash of the caller's choosing, which holds until that launch, or until a
// recording starts or ends. Rejects when Android refuses it.
export async function prepareNextSplash(splash: Splash): Promise<void> {
  prepared = true
  try {
    await setNextSplash(splash)
  } catch (error) {
    prepared = false
    throw error
  }
}

// Gives the choice back to the app: the launch a splash was prepared for has come.
export function dropPreparedSplash(): void {
  prepared = false
}

// The app's own choice, from the recording as it stands; a prepared splash stays. It also says what the
// fade waits for, since an activity opened onto a live JavaScript runtime lets its splash go before
// JavaScript speaks. Refused, the next launch shows the splash chosen before. A missing module is logged
// once, by hideSplash.
export async function chooseNextSplash(): Promise<void> {
  if (splashModuleMissing) return
  try {
    const phase = await recordingNow()
    tellFade(fadeReleaseFor(phase))
    if (!prepared) await setNextSplash(splashFor(phase))
  } catch (error) {
    logEvent('warn', 'launch', 'the next splash could not be chosen', { errorClass: errorClass(error) })
  }
}

// The app's choice once a recording has started or ended, which a prepared splash gives way to.
export function rechooseNextSplash(): Promise<void> {
  dropPreparedSplash()
  return chooseNextSplash()
}
