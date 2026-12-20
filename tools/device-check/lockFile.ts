import { linkSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { sleep } from './adb'
import { isRunning, type ProcessRef, type Processes } from './processes'

// A lock held by one process, as a file naming it.
export interface LockFile {
  // The process holding the lock, if it still runs.
  holder(): ProcessRef | null
  // The process that died holding the lock; null once the system gave its id to another process.
  dead(): ProcessRef | null
  // Takes the lock for this process: null once taken, else the live process that has it. A lock
  // left by a dead process is taken over.
  take(): ProcessRef | null
  release(): void
}

function namedIn(text: string): ProcessRef | null {
  try {
    const { pid, started } = JSON.parse(text) as Partial<ProcessRef>
    return pid === undefined || started === undefined ? null : { pid, started }
  } catch {
    return null
  }
}

export function lockFile(path: string, processes: Processes): LockFile {
  // Read once, so that no file, a lock let go of, is told from one naming a process that died.
  const recorded = (): ProcessRef | 'nobody' | null => {
    let text: string
    try {
      text = readFileSync(path, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      return null
    }
    return namedIn(text) ?? 'nobody'
  }

  const namedProcess = () => {
    const named = recorded()
    return named === 'nobody' ? null : named
  }

  const holder = () => {
    const named = namedProcess()
    return named !== null && isRunning(processes, named) ? named : null
  }

  const dead = () => {
    const named = namedProcess()
    return named !== null && processes.started(named.pid) === null ? named : null
  }

  const release = () => {
    if (holder()?.pid === processes.self().pid) rmSync(path, { force: true })
  }

  // The file appears with its content, linked from one written beside it: another process never
  // reads a lock that names nobody yet.
  const create = (): boolean => {
    const self = processes.self()
    const written = `${path}.${self.pid}`
    writeFileSync(written, JSON.stringify(self))
    try {
      linkSync(written, path)
      return true
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      return false
    } finally {
      rmSync(written, { force: true })
    }
  }

  // Deletes the lock of a dead process, or one naming nobody. This alone deletes another's lock, under
  // a lock of its own: a file that still names a process once it is known dead stays until it goes
  // here. Null once done, else the live process doing it.
  const clearDead = (): ProcessRef | null => {
    const clearing = lockFile(`${path}.clearing`, processes)
    const other = clearing.take()
    if (other !== null) return other
    try {
      const named = recorded()
      const left = named === 'nobody' || (named !== null && !isRunning(processes, named))
      if (left && isDeepStrictEqual(recorded(), named)) rmSync(path, { force: true })
      return null
    } finally {
      clearing.release()
    }
  }

  const take = () => {
    mkdirSync(dirname(path), { recursive: true })
    while (!create()) {
      const busy = holder() ?? clearDead()
      if (busy !== null) return busy
    }
    return null
  }

  return { holder, dead, take, release }
}

interface Wait {
  // What is done under the lock, as a run that waited too long says.
  doing: string
  // As long as it takes to read and write a file, unless told.
  waitMs?: number
  pollMs?: number
}

// Runs `body` holding the lock, once the process that has it lets go of it. `waited` is whether
// another one had it first.
export async function underLock<T>(lock: LockFile, { doing, waitMs = 10_000, pollMs = 20 }: Wait, body: (waited: boolean) => Promise<T> | T): Promise<T> {
  const waitedFrom = Date.now()
  let holder = lock.take()
  const waited = holder !== null
  while (holder !== null) {
    if (Date.now() - waitedFrom > waitMs) throw new Error(`another toolkit run (pid ${holder.pid}) has been ${doing} for too long`)
    await sleep(pollMs)
    holder = lock.take()
  }
  try {
    return await body(waited)
  } finally {
    lock.release()
  }
}
