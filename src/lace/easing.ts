export const mix = (from: number, to: number, k: number): number => from + (to - from) * k

export const clamp = (value: number): number => Math.max(0, Math.min(1, value))

// How far `now` is between two moments, from 0 to 1.
export const between = (now: number, from: number, to: number): number => clamp((now - from) / (to - from))

// Slow at both ends, for a value from 0 to 1.
export const smooth = (k: number): number => k * k * (3 - 2 * k)
