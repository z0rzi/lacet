import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { adbBinary, serial, sleep } from './adb'
import { evidenceDir, nextShotBase } from './evidence'
import { ffprobe } from './ffmpeg'
import { requireForeground } from './screen'
import { ffprobeArgs, parseVideoStats, recordingStarted, scrcpyArgs, stepStart, videoReport } from './videoPlan'

const START_TIMEOUT_MS = 15_000
const STOP_TIMEOUT_MS = 10_000

interface Recording {
  // When the recording started, by the PC's clock.
  startedAt: number
  stop(): Promise<void>
}

function requireScrcpy(): void {
  const probe = spawnSync('scrcpy', ['--version'], { encoding: 'utf8' })
  if (probe.error || probe.status !== 0) throw new Error('scrcpy is not on PATH: run devcheck inside `nix-shell -p scrcpy`')
}

function exited(child: ChildProcess, timeoutMs: number): Promise<boolean> {
  if (child.exitCode !== null || child.signalCode !== null) return Promise.resolve(true)
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), timeoutMs)
    child.once('exit', () => {
      clearTimeout(timer)
      resolve(true)
    })
  })
}

// scrcpy on the toolkit's adb, resolved once it says it records; its output is kept for a failure.
// Into a pipe scrcpy buffers its lines until it exits: stdbuf, which execs it, makes it say each
// at once.
async function startScrcpy(id: string, file: string): Promise<Recording> {
  const child = spawn('stdbuf', ['-oL', '-eL', 'scrcpy', ...scrcpyArgs(id, file)], { env: { ...process.env, ADB: adbBinary() }, stdio: ['ignore', 'pipe', 'pipe'] })
  let output = ''
  const started = new Promise<number>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`scrcpy did not start recording within ${START_TIMEOUT_MS / 1000} s:\n${output.trim()}`)), START_TIMEOUT_MS)
    const read = (chunk: Buffer) => {
      output += chunk.toString()
      if (recordingStarted(output)) {
        clearTimeout(timer)
        resolve(Date.now())
      }
    }
    child.stdout?.on('data', read)
    child.stderr?.on('data', read)
    child.once('exit', (code) => {
      clearTimeout(timer)
      reject(new Error(`scrcpy exited (${code}) before recording:\n${output.trim()}`))
    })
    child.once('error', (error) => {
      clearTimeout(timer)
      reject(new Error(`scrcpy could not start: ${error.message}`))
    })
  })
  try {
    return {
      startedAt: await started,
      stop: async () => {
        child.kill('SIGINT')
        if (await exited(child, STOP_TIMEOUT_MS)) return
        child.kill('SIGKILL')
        throw new Error(`scrcpy did not finish the recording within ${STOP_TIMEOUT_MS / 1000} s:\n${output.trim()}`)
      },
    }
  } catch (error) {
    child.kill('SIGKILL')
    throw error
  }
}

function describeVideo(file: string): string {
  const probed = ffprobe(ffprobeArgs(file))
  if ('failure' in probed) return videoReport(file, probed)
  return videoReport(file, parseVideoStats(probed.output) ?? { failure: `unreadable ffprobe output: ${probed.output.trim()}` })
}

// Records the screen while the steps run, then the tail. A video that ends on another app is
// deleted, as it may hold that app.
export async function video(name: string, tailMs: number, runSteps: (stepTime: () => string) => Promise<number>): Promise<number> {
  requireScrcpy()
  const id = await serial()
  await requireForeground()
  const file = join(evidenceDir(), `${nextShotBase(evidenceDir(), name)}.mp4`)
  const recording = await startScrcpy(id, file)
  let code: number
  try {
    code = await runSteps(() => stepStart(recording.startedAt, Date.now()))
    await sleep(tailMs)
  } finally {
    await recording.stop()
  }
  try {
    await requireForeground()
  } catch (error) {
    rmSync(file, { force: true })
    console.error('the video is deleted')
    throw error
  }
  console.log(describeVideo(file))
  return code
}
