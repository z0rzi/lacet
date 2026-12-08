type Queue = (operation: () => Promise<void>) => Promise<unknown>

// Runs the operation as one turn of the queue when that turn starts within boundMs. Past it, onLate
// is called and the operation runs at once outside the queue; the turn, when it comes, does nothing,
// so the operation runs once either way. Needs a runtime whose timers run: never on a headless path.
export function turnWithin<T>(queue: Queue, boundMs: number, operation: () => Promise<T>, onLate: () => void): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let started = false
    const run = (): Promise<T> => {
      started = true
      const result = operation()
      result.then(resolve, reject)
      return result
    }
    const timer = setTimeout(() => {
      if (started) return
      onLate()
      void run()
    }, boundMs)
    queue(async () => {
      if (started) return
      clearTimeout(timer)
      await run()
    }).catch(() => {})
  })
}
