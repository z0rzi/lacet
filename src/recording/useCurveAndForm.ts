import { useMemo, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { ElevationProfile } from '../elevation'
import type { CompanionCurve } from '../movingTime/companionCurve'
import { form } from '../movingTime/form'
import type { PersonalCurve } from '../movingTime/personalCurve'
import { trailMatcher } from '../movingTime/trailMatcher'
import { useCurves } from '../movingTime/useCurves'
import type { Sport } from '../sport/sport'
import { selectLiveSegments } from './liveSegments'
import { selectCompany, useRecordingStore } from './recordingStore'

// What the recording's moving times are read from: its sport's Personal curve, the Form of the whole
// recording against it, measured along the trail being followed, and the Companion curves of the
// session's company, whether People is on or off. With no Personal curve there is nothing to bend, and
// the Form is 1. While the times are not `shown`, no curve is asked for, and the Form stays as last
// measured. The live points are in the order of their Segments.
export function useCurveAndForm(
  sport: Sport,
  trail: ElevationProfile,
  shown: boolean,
): { curve: PersonalCurve | null; form: number; companionCurves: readonly CompanionCurve[] } {
  const company = useRecordingStore(useShallow(selectCompany))
  const { curve, companionCurves } = useCurves(sport, company, shown)
  const livePoints = useRecordingStore((s) => s.livePoints)
  const trailElesOf = useMemo(() => trailMatcher(trail), [trail])
  const measured = useMemo(() => {
    if (!shown) return null
    return curve === null ? 1 : form(curve, selectLiveSegments({ livePoints }), trailElesOf(livePoints))
  }, [shown, curve, livePoints, trailElesOf])
  const [held, setHeld] = useState(1)
  if (measured !== null && !Object.is(measured, held)) setHeld(measured)
  return { curve, form: measured ?? held, companionCurves }
}
