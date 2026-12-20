import { rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { lockFile, underLock } from './lockFile'
import { hostProcesses, type ProcessRef } from './processes'
import { readSaved, save } from './savedJson'

// What the toolkit keeps per phone, not per worktree: the reservation (`reservation.ts`), the walk's
// mark, the lock of the walk that moves, the recorder's lock and capture, and the locks of a reader
// or recorder start. Every agent on this machine sees the same ones, so one agent has the phone at a
// time and each process is started once. That holds only while every checkout gives the folder the
// same name.
export const PHONES_DIR = join(process.env.XDG_RUNTIME_DIR ?? tmpdir(), 'on-foot-device-check')

export interface WalkState {
  route: string
  mark: number
  offset: number
}

export interface PhoneMemory {
  walk: WalkState | null
}

const EMPTY: PhoneMemory = { walk: null }

const statePath = (serial: string) => join(PHONES_DIR, `${serial}.json`)
const moveLockPath = (serial: string) => join(PHONES_DIR, `${serial}.lock`)
const recorderLockPath = (serial: string) => join(PHONES_DIR, `${serial}.recorder.lock`)
export const capturePath = (serial: string) => join(PHONES_DIR, `${serial}.app-log.txt`)
export const recorderErrorsPath = (serial: string) => join(PHONES_DIR, `${serial}.recorder-errors.txt`)
// The cause a recorder that could not go on leaves for the next command.
export const recorderFailurePath = (serial: string) => join(PHONES_DIR, `${serial}.recorder-failure.txt`)

export type PerPhoneProcess = 'reader' | 'recorder'

const startLockPath = (serial: string, process: PerPhoneProcess) => join(PHONES_DIR, `${serial}.${process}-start.lock`)
const START_POLL_MS = 200

const LAST_PHONE = join(PHONES_DIR, 'last-phone.json')

// The phone the toolkit last used on this machine, known while it is unplugged; null before the first.
export const lastPhone = (): string | null => readSaved<{ serial: string }>(LAST_PHONE)?.serial ?? null

export const rememberPhone = (serial: string) => save(LAST_PHONE, { serial })

export function readMemory(serial: string): PhoneMemory {
  return { ...EMPTY, ...readSaved<PhoneMemory>(statePath(serial)) }
}

export function updateMemory(serial: string, change: Partial<PhoneMemory>): void {
  save(statePath(serial), { ...readMemory(serial), ...change })
}

const moveLock = (serial: string) => lockFile(moveLockPath(serial), hostProcesses)
const recorderLock = (serial: string) => lockFile(recorderLockPath(serial), hostProcesses)

// The move holding the phone, if that process still runs, and its PID.
export const movingProcess = (serial: string) => moveLock(serial).holder()
export const runningMove = (serial: string) => movingProcess(serial)?.pid ?? null

export const movingWalk = ({ pid }: ProcessRef) => new Error(`a walk of yours is moving (pid ${pid}): wait for its end, or \`walk stop --force\` cuts it short`)

export function acquireMove(serial: string): void {
  const holder = moveLock(serial).take()
  if (holder !== null) throw movingWalk(holder)
}

export const releaseMove = (serial: string) => moveLock(serial).release()

// Runs `start` once no other toolkit run is starting the same process for this phone, so one starts
// it and the others, once they have waited, find it running. `waited` is whether another run held
// the lock first.
export function underStartLock<T>(serial: string, which: PerPhoneProcess, waitMs: number, start: (waited: boolean) => Promise<T>): Promise<T> {
  const lock = lockFile(startLockPath(serial, which), hostProcesses)
  return underLock(lock, { doing: `starting the ${which}`, waitMs, pollMs: START_POLL_MS }, start)
}

// The PID of the recorder of this phone, if it still runs.
export const runningRecorder = (serial: string) => recorderLock(serial).holder()?.pid ?? null

// Taken by the recorder itself: null once taken, else the PID of the live recorder holding it.
export const takeRecorderLock = (serial: string) => recorderLock(serial).take()?.pid ?? null

// The PID of a recorder that died, whose adb children may outlive it in the group it led.
export const deadRecorder = (serial: string) => recorderLock(serial).dead()?.pid ?? null

export const clearRecorderLock = (serial: string) => rmSync(recorderLockPath(serial), { force: true })

export function clearWalk(serial: string): void {
  rmSync(moveLockPath(serial), { force: true })
  updateMemory(serial, { walk: null })
}
