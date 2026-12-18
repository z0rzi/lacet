// Milliseconds as the toolkit's options take them, seconds as its output prints them.
export function checkWholeMs(option: string, ms: number, min: number, max: number): void {
  if (!Number.isInteger(ms) || ms < min || ms > max) throw new Error(`${option} must be a whole number of milliseconds from ${min} to ${max}`)
}

export const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`
