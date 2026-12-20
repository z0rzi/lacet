import { useCallback, useEffect, useState } from 'react'
import { onAppLeavesForeground } from './appActivity'
import { startCountdown } from './startCountdown'

// As often as the bar's fill eases to a new width (ProgressFill).
const TICK_MS = 100

interface Run {
  since: number
  touched: boolean
  // Full: the bar holds and nothing is due again.
  over: boolean
}

// The start sheet's countdown, from its presentation: `onDue` is called once when it is full. A
// touched choice stops it for good; closing the sheet or the app leaving the foreground cancels it.
export function useStartCountdown(onDue: () => void) {
  const [run, setRun] = useState<Run | null>(null)
  const [now, setNow] = useState(0)

  useEffect(() => {
    if (!run || run.touched || run.over) return
    const { since, touched } = run
    const tick = setInterval(() => {
      const t = Date.now()
      setNow(t)
      if (startCountdown(t - since, touched).due) {
        clearInterval(tick)
        setRun((r) => r && { ...r, over: true })
        onDue()
      }
    }, TICK_MS)
    const stopListening = onAppLeavesForeground(() => setRun(null))
    return () => {
      clearInterval(tick)
      stopListening()
    }
  }, [run, onDue])

  const begin = useCallback(() => {
    const t = Date.now()
    setNow(t)
    setRun({ since: t, touched: false, over: false })
  }, [])
  const touch = useCallback(() => setRun((r) => r && !r.over ? { ...r, touched: true } : r), [])
  const cancel = useCallback(() => setRun(null), [])

  const progress = run ? startCountdown(now - run.since, run.touched).progress : 0
  return { progress, begin, touch, cancel }
}
