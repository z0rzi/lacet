// Watches for something that stops a long command while it runs: `look` gives it once it has come, null
// until then, at each interval, and `onSeen` is called the first time it has. `end` stops the watch after
// one last look, and gives it if it ever came. A look that fails tells nothing.
export function watch<T>(look: () => Promise<T | null>, onSeen: () => void, everyMs: number): { end(): Promise<T | null> } {
  let seen: T | null = null
  let underWay: Promise<void> | null = null
  const once = async () => {
    seen ??= await look().catch(() => null)
  }
  const timer = setInterval(() => {
    if (underWay !== null || seen !== null) return
    underWay = once().then(() => {
      underWay = null
      if (seen !== null) onSeen()
    })
  }, everyMs)
  return {
    end: async () => {
      clearInterval(timer)
      await underWay
      await once()
      return seen
    },
  }
}
