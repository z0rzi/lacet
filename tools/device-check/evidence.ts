import { mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { day, pad } from './duration'

const REPO_ROOT = join(__dirname, '..', '..')
const evidenceIn = (checkout: string) => join(checkout, '.scratch', 'device-checks')
// This checkout's evidence: one folder a day under it, each check's files numbered in it. The
// environment puts it elsewhere for the toolkit's own tests, whose releases delete its snapshots.
export const EVIDENCE_ROOT = process.env.DEVCHECK_EVIDENCE ?? evidenceIn(REPO_ROOT)

// Today's folder, in this checkout unless another is given.
export function evidenceDir(checkout = REPO_ROOT): string {
  const dir = join(checkout === REPO_ROOT ? EVIDENCE_ROOT : evidenceIn(checkout), day(Date.now()))
  mkdirSync(dir, { recursive: true })
  return dir
}

export function nextShotNumber(fileNames: string[]): number {
  const numbers = fileNames.map((f) => /^(\d{2,})-/.exec(f)).filter((m) => m !== null).map((m) => Number(m[1]))
  return Math.max(0, ...numbers) + 1
}

export function slug(name: string): string {
  return name.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function shotBase(n: number, name: string): string {
  return `${pad(n)}-${slug(name)}`
}

export function nextShotBase(dir: string, name: string): string {
  return shotBase(nextShotNumber(readdirSync(dir)), name)
}
