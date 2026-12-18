import { spawnSync } from 'node:child_process'

export type Probed = { output: string } | { failure: string }

// Runs ffmpeg quietly, overwriting its output; the failure as a line, or null.
export function ffmpeg(args: string[]): string | null {
  const run = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', ...args], { encoding: 'utf8' })
  if (run.error) return run.error.message
  return run.status === 0 ? null : run.stderr.trim() || `ffmpeg exited ${run.status}`
}

// Runs ffprobe; its output, or the failure as a line.
export function ffprobe(args: string[]): Probed {
  const run = spawnSync('ffprobe', args, { encoding: 'utf8' })
  if (run.error) return { failure: run.error.message }
  return run.status === 0 ? { output: run.stdout } : { failure: run.stderr.trim() || `ffprobe exited ${run.status}` }
}
