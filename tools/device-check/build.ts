import { spawn } from 'node:child_process'
import { createFingerprintAsync } from 'expo/fingerprint'
import { askIfThere, shell } from './adb'
import { askForPublishedSide, forgetPublishedSide, lookAtApp, ownersRecording, ownerStartedRecording, putOnCopy } from './appSide'
import { architectureEnv, phoneArchitecture } from './buildArchitecture'
import { describeIdentity, identityEnv, type BuildIdentity } from './buildIdentity'
import { childExit } from './childExit'
import { hostProcesses, signalGroup } from './processes'
import { NotTheHolder } from './reservation'
import { thisPhone } from './thisPhone'
import { watch } from './watch'
import { REPO_ROOT, workingTree } from './workingTree'

// Every build an agent makes answers check hooks; the bundler inlines the flag.
const HOOKS_FLAG = { EXPO_PUBLIC_DEBUG_CHECK_HOOKS: '1' }

const LOOK_FOR_OWNER_MS = 15_000

// Why the phone is no longer this build's; null while it is. An unplugged phone is no obstacle: it is looked
// at again.
const whyLost = () =>
  askIfThere<string | null>(async () => {
    try {
      await thisPhone.stillHeld()
      return null
    } catch (error) {
      if (error instanceof NotTheHolder) return error.message
      throw error
    }
  }, null)

// That the owner started recording, for an app on their data as the build began; null while they did not.
async function whyStopped(): Promise<string | null> {
  const recording = await askIfThere(ownerStartedRecording, null)
  return recording === null ? null : `the build is stopped: ${recording}`
}

// `expo run:android` builds, installs and opens the app. It runs a tree of processes, the install among
// them, so it leads a process group, stopped whole: with this command, or once the owner took the phone
// back or records, as the install would close the app in their hands. With the app `onCopy`, a recording is
// the agent's: the system, which tells of it with nothing published, does not say on which side it runs.
async function runExpo(env: Record<string, string>, onCopy: boolean) {
  const child = spawn('npx', ['expo', 'run:android', '--variant', 'release', '--no-bundler'], {
    cwd: REPO_ROOT,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'inherit', 'inherit'],
    detached: true,
  })
  const childStarted = child.pid === undefined ? null : hostProcesses.started(child.pid)
  const signal = (name: NodeJS.Signals) => child.pid !== undefined && signalGroup(child.pid, name)
  const ended = childExit(child, 'expo run:android', () => signal('SIGTERM'))
  if (child.pid !== undefined && childStarted !== null) {
    await thisPhone.alsoRuns({ pid: child.pid, started: childStarted }).catch((error: unknown) => {
      signal('SIGTERM')
      throw error
    })
  }
  const owner = watch(async () => (await whyLost()) ?? (onCopy ? null : await whyStopped()), () => signal('SIGTERM'), LOOK_FOR_OWNER_MS)
  let reason: string | null = null
  const end = await ended.finally(async () => {
    reason = await owner.end()
  })
  // What of the group outlived the stop.
  if (end.stopped || reason !== null) signal('SIGKILL')
  if (reason !== null) throw new Error(reason)
  return end
}

// The release build of the checkout, naming itself: its identity is computed here, outside the
// app's config, whose fingerprint would otherwise change with it, and reaches the config through
// the environment. Native code is compiled for the phone's architecture only, as the build is
// for that phone. It ends with the app on a check copy, the one this reservation made if it is in
// place. Refused while the owner records.
export async function build(): Promise<{ code: number; report?: string }> {
  await askForPublishedSide()
  const recording = await ownersRecording()
  if (recording !== null) throw new Error(`refused: ${recording}`)
  const { onCopy } = await lookAtApp()
  // Before anything long, so that what the app publishes from here on stays for the watch to read.
  await forgetPublishedSide()
  const tree = workingTree()
  const { hash } = await createFingerprintAsync(REPO_ROOT, { platforms: ['android'] })
  const identity: BuildIdentity = { ...tree, fingerprint: hash }
  const architecture = phoneArchitecture(await shell('getprop ro.product.cpu.abilist'))
  console.log(`building ${describeIdentity(identity)}, for ${architecture ?? 'every architecture'}`)
  const { code, stopped } = await runExpo({ ...identityEnv(identity), ...architectureEnv(architecture), ...HOOKS_FLAG }, onCopy)
  if (stopped) return { code }
  if (code !== 0) {
    // The app still installed publishes its side again as it answers. The build's own failure is what is
    // reported: with no answer, the commands that need the copy are refused, and name `build`.
    await askForPublishedSide()
    return { code }
  }
  // A `state` sent during the build had the app before it publish its side again.
  await forgetPublishedSide()
  const copy = await putOnCopy(await thisPhone.ownCopy(), (line) => console.log(line)).catch(async (error: unknown) => {
    // A tap just before the install, which the new app alone can tell of.
    const reason = await whyLost()
    throw reason === null ? error : new Error(reason)
  })
  if (copy === null) throw new Error('installed, but the app makes no check copy: this checkout may be older than check copies')
  await thisPhone.madeCopy(copy)
  return { code, report: 'the app is on a check copy' }
}
