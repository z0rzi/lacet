import { parseArgs, type ParseArgsConfig } from 'node:util'
import { errorMessage } from './errorMessage'
import type { Point } from './screenPoint'

export class UsageError extends Error {}

export const num = (value: string | undefined, name: string): number | undefined => {
  if (value === undefined) return undefined
  const n = Number(value)
  if (!Number.isFinite(n)) throw new UsageError(`--${name} must be a number`)
  return n
}

export const exactly = (positionals: string[], count: number, what: string): string[] => {
  if (positionals.length !== count) throw new UsageError(`expected ${what}`)
  return positionals
}

// node's parseArgs, its refusals (an unknown option, a missing value) read as usage errors.
export function options<T extends NonNullable<ParseArgsConfig['options']>>(args: string[], spec: T) {
  try {
    return parseArgs({ args, allowPositionals: true, options: spec })
  } catch (error) {
    throw new UsageError(errorMessage(error))
  }
}

// A check of a pure precondition, its refusal read as a usage error.
export function usage(check: () => void): void {
  try {
    check()
  } catch (error) {
    throw new UsageError(errorMessage(error))
  }
}

export function pair(value: string, message: string): [number, number] {
  const parts = value.split(',').map((part) => (part.trim() === '' ? NaN : Number(part)))
  if (parts.length !== 2 || parts.some((n) => !Number.isFinite(n))) throw new UsageError(message)
  return [parts[0], parts[1]]
}

export function screenPoint(value: string, name: string): Point {
  const [x, y] = pair(value, `${name} must be X,Y in screen pixels`)
  return { x, y }
}

// A trail or an activity by the id `list` gives.
export function itemArgs(args: string[], signature: string): { kind: 'trail' | 'activity'; id: number } {
  const [kind, id] = exactly(args, 2, signature)
  if (kind !== 'trail' && kind !== 'activity') throw new UsageError(`expected ${signature}`)
  if (!/^\d+$/.test(id)) throw new UsageError('the id must be a whole number, as `list` gives it')
  return { kind, id: Number(id) }
}

export const noArguments = (name: string) => (args: string[]) => {
  exactly(args, 0, `${name} with no arguments`)
  return {}
}
