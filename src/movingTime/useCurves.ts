import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { Sport } from '../sport/sport'
import type { CompanionCurve } from './companionCurve'
import { selectCompanionCurves, selectCurve, useCurveStore } from './curveStore'
import type { PersonalCurve } from './personalCurve'

// The sport's Personal curve and the Companion curves of the company's names. Their outings are followed
// only while the caller's times are `shown`; the curves held stay in use meanwhile.
export function useCurves(
  sport: Sport,
  company: readonly string[],
  shown: boolean,
): { curve: PersonalCurve | null; companionCurves: readonly CompanionCurve[] } {
  const watch = useCurveStore((s) => s.watch)
  useEffect(() => (shown ? watch(sport, company) : undefined), [watch, sport, company, shown])
  const curve = useCurveStore(selectCurve(sport))
  const companionCurves = useCurveStore(useShallow(selectCompanionCurves(sport, company)))
  return { curve, companionCurves }
}
