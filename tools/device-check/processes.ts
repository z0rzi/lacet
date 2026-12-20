import { readFileSync } from 'node:fs'
import { sleep } from './adb'

// A process by its id and its start, since the system gives an id again once its process is gone.
export interface ProcessRef {
  pid: number
  started: string
}

// The processes of this machine, as a lock or a reservation asks about them.
export interface Processes {
  self(): ProcessRef
  // When the process with this id started, in the system's own count; null when none runs.
  started(pid: number): string | null
}

export const isRunning = (processes: Processes, { pid, started }: ProcessRef) => processes.started(pid) === started

// The fields of `/proc/<pid>/stat` from the third, the state: the second, the program's name in
// parentheses, may hold spaces and parentheses.
const fieldsOf = (stat: string) => stat.slice(stat.lastIndexOf(')') + 2).split(' ')

const statOf = (pid: number) => readFileSync(`/proc/${pid}/stat`, 'utf8')

// The start is the 22nd field. An ended process its parent
// has not read yet (Z) runs nothing.
export function startOf(stat: string): string | null {
  const fields = fieldsOf(stat)
  return fields[0] === 'Z' || fields[0] === 'X' ? null : fields[19]
}

function started(pid: number): string | null {
  try {
    return startOf(statOf(pid))
  } catch {
    return null
  }
}

export const hostProcesses: Processes = {
  self: () => {
    const start = started(process.pid)
    if (start === null) throw new Error('cannot read when this process started from /proc')
    return { pid: process.pid, started: start }
  },
  started,
}

const END_POLL_MS = 100

// The group is the fifth field, named after the process that leads it.
function leadsGroup(pid: number): boolean {
  try {
    return Number(fieldsOf(statOf(pid))[2]) === pid
  } catch {
    return false
  }
}

// Signals a process, or the group it leads for a negative id; one already gone needs none.
function signal(pid: number, name: NodeJS.Signals): void {
  try {
    process.kill(pid, name)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ESRCH') throw error
  }
}

// Signals the group a process leads, its children among them.
export const signalGroup = (leader: number, name: NodeJS.Signals) => signal(-leader, name)

// Stops a process of this machine, with the group it leads if it leads one. It is given the time to end
// what it started, then what is left is killed.
export async function endProcess(target: ProcessRef, graceMs: number): Promise<void> {
  if (!isRunning(hostProcesses, target)) return
  const whole = leadsGroup(target.pid) ? -target.pid : target.pid
  signal(whole, 'SIGTERM')
  for (const asked = Date.now(); isRunning(hostProcesses, target) && Date.now() - asked < graceMs; ) await sleep(END_POLL_MS)
  if (whole < 0 || isRunning(hostProcesses, target)) signal(whole, 'SIGKILL')
}
