import { useEffect } from 'react'
import type { Sport } from '../sport/sport'
import { selectCurve, useCurveStore } from './curveStore'
import type { PersonalCurve } from './personalCurve'

// The sport's Personal curve. Its outings are followed only while the caller's times are `shown`; the
// curve held stays in use meanwhile.
export function usePersonalCurve(sport: Sport, shown: boolean): PersonalCurve | null {
  const watch = useCurveStore((s) => s.watch)
  useEffect(() => (shown ? watch(sport) : undefined), [watch, sport, shown])
  return useCurveStore(selectCurve(sport))
}
