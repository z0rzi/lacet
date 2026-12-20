import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

// What a file of the toolkit's state holds; null when there is none, or it is unreadable.
export function readSaved<T>(path: string): Partial<T> | null {
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as Partial<T>
  } catch {
    return null
  }
}

// Replaced whole, so a reader never finds half of it.
export function save(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true })
  const tmp = `${path}.${process.pid}`
  writeFileSync(tmp, JSON.stringify(value))
  renameSync(tmp, path)
}
