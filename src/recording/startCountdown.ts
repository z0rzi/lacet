const START_COUNTDOWN_MS = 4000

// The start sheet's countdown: how full "Start now"'s bar is, and whether the recording is to start.
interface StartCountdown {
  progress: number
  due: boolean
}

// The countdown since the sheet was presented. A touched choice stops it for good.
export function startCountdown(elapsedMs: number, touched: boolean): StartCountdown {
  if (touched) return { progress: 0, due: false }
  const progress = Math.min(Math.max(elapsedMs / START_COUNTDOWN_MS, 0), 1)
  return { progress, due: progress === 1 }
}
