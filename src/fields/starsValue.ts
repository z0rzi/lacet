import type { StarsValue } from './field'

// A stored count of stars that is not a whole number from 1 to the field's count reads as no value.
export function readStars(value: StarsValue, stored: string | number | null | undefined): number | null {
  return typeof stored === 'number' && Number.isInteger(stored) && stored >= 1 && stored <= value.count ? stored : null
}

// The average of counts of stars, rounded half up to one decimal, or none of no count.
export function averageStars(counts: readonly number[]): number | null {
  if (counts.length === 0) return null
  const sum = counts.reduce((total, count) => total + count, 0)
  return Math.round((sum * 10) / counts.length) / 10
}
