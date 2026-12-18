import { checkWholeMs, seconds } from './duration'

export const DEFAULT_TAIL_MS = 1000
const MAX_TAIL_MS = 10_000
const MAX_FPS = 60

export function checkTail(ms: number): void {
  checkWholeMs('--tail', ms, 0, MAX_TAIL_MS)
}

// scrcpy recording the phone's screen from the PC, touching nothing on it.
export function scrcpyArgs(serial: string, file: string): string[] {
  return [`--serial=${serial}`, '--no-window', '--no-audio', '--no-control', `--max-fps=${MAX_FPS}`, `--record=${file}`]
}

export function recordingStarted(output: string): boolean {
  return /Recording started/.test(output)
}

export function stepStart(recordingStartedAt: number, stepStartedAt: number): string {
  return `+${seconds(stepStartedAt - recordingStartedAt)}`
}

export interface VideoStats { frames: number; ms: number }

export function ffprobeArgs(file: string): string[] {
  return ['-v', 'error', '-count_frames', '-select_streams', 'v', '-show_entries', 'stream=nb_read_frames:format=duration', '-of', 'default=nw=1:nk=1', file]
}

// ffprobe's answer to `ffprobeArgs`: the frame count, then the length in seconds.
export function parseVideoStats(output: string): VideoStats | null {
  const [frames, length] = output.trim().split('\n').map(Number)
  if (!Number.isInteger(frames) || !Number.isFinite(length)) return null
  return { frames, ms: Math.round(length * 1000) }
}

export function videoReport(file: string, stats: VideoStats | { failure: string }): string {
  if ('failure' in stats) return `video: ${file} (no frame count or length: ${stats.failure})`
  return `video: ${file} (${stats.frames} frames over ${seconds(stats.ms)}; a frame only when the screen changed)`
}
