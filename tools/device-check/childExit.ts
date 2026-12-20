import type { ChildProcess } from 'node:child_process'

const STOPS = ['SIGTERM', 'SIGINT', 'SIGHUP'] as const

interface ChildEnd {
  code: number
  // This command was stopped meanwhile, and stopped its child.
  stopped: boolean
}

// How a child process that shares this one's terminal ended; `name` says which one could not run.
// Stopped, the command stops its child too, through `stop`: it would otherwise go on under the next
// agent's reservation.
export async function childExit(child: ChildProcess, name: string, stop: () => void = () => child.kill()): Promise<ChildEnd> {
  let stopped = false
  const onStop = () => {
    stopped = true
    stop()
  }
  for (const signal of STOPS) process.on(signal, onStop)
  try {
    const code = await new Promise<number>((resolve, reject) => {
      child.on('error', (error) => reject(new Error(`${name} could not run: ${error.message}`)))
      child.on('exit', (exit, signal) => resolve(exit ?? (signal === null ? 1 : 128)))
    })
    return { code, stopped }
  } finally {
    for (const signal of STOPS) process.off(signal, onStop)
  }
}
