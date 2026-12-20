// Milliseconds as the toolkit's options take them, seconds as its output prints them.
export function checkWholeMs(option: string, ms: number, min: number, max: number): void {
  if (!Number.isInteger(ms) || ms < min || ms > max) throw new Error(`${option} must be a whole number of milliseconds from ${min} to ${max}`)
}

// A number with the zeros that fill its width, as clocks and dates print it.
export const pad = (n: number, width = 2) => String(n).padStart(width, '0')

export const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`

// An instant as the time of day, hours and minutes.
export function clock(ms: number): string {
  const time = new Date(ms)
  return `${pad(time.getHours())}:${pad(time.getMinutes())}`
}

// An instant's day, as a folder or a list names it.
export function day(ms: number): string {
  const date = new Date(ms)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
