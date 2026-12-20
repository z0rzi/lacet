import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'

interface Surroundings {
  env?: NodeJS.ProcessEnv
  // Where what it prints on stderr goes: the test's own output unless told.
  stderr?: 'inherit' | 'ignore'
}

// What node takes to run a TypeScript file of the toolkit.
export const scriptArgs = (path: string, args: string[]) => ['--import', 'tsx', path, ...args]

// Runs a TypeScript file of the toolkit as a process of its own, whose printed lines are read one
// by one.
export function startScript(path: string, args: string[], { env = process.env, stderr = 'inherit' }: Surroundings = {}) {
  const child = spawn(process.execPath, scriptArgs(path, args), { env, stdio: ['pipe', 'pipe', stderr] })
  const exitCode = once(child, 'close').then(([code]) => code as number | null)
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]()
  return {
    child,
    exitCode,
    // The next line, undefined once it has ended.
    line: async () => (await lines.next()).value as string | undefined,
  }
}
