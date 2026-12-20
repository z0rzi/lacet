export interface DragIo {
  // Throws unless the app in front may be touched.
  requireFront(): Promise<unknown>
  // Puts the finger down and moves it; one that fails leaves it up.
  pressAndMove(): Promise<unknown>
  lift(): Promise<unknown>
  sleep(ms: number): Promise<void>
  // Throws once the app left the check copy.
  requireCopy(): Promise<void>
  // The screenshot's files and the labels read with it, as printed.
  shot(): Promise<string>
}

// Drags, rests the finger for the hold, takes the shot under it, then lifts it. Whatever fails while the
// finger is down, the lift is sent, and the first failure is the one thrown.
export async function holdDrag(holdMs: number, io: DragIo): Promise<string> {
  await io.requireFront()
  await io.pressAndMove()
  let seen: string
  try {
    await io.sleep(holdMs)
    await io.requireCopy()
    seen = await io.shot()
  } catch (error) {
    await io.lift().catch(() => undefined)
    throw error
  }
  await io.lift()
  return seen
}
