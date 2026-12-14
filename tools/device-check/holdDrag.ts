import type { DragPlan } from './dragPlan'
import { errorMessage } from './errorMessage'

export interface DragIo {
  // Throws unless the app in front may be touched.
  requireFront(): Promise<unknown>
  send(script: string): Promise<unknown>
  sleep(ms: number): Promise<void>
  // The screenshot's files and the labels read with it, as printed.
  shot(): Promise<string>
  report(text: string): void
}

async function lift(plan: DragPlan, io: DragIo): Promise<void> {
  try {
    await io.send(plan.lift)
  } catch (error) {
    io.report(`the finger may still be down: ${errorMessage(error)}`)
    throw error
  }
}

// Drags, rests the finger for the hold, takes the shot under it, then lifts it. Whatever fails
// once the finger may be down, the lift is sent, and the first failure is the one thrown.
export async function holdDrag(plan: DragPlan, holdMs: number, io: DragIo): Promise<string> {
  await io.requireFront()
  let seen: string
  try {
    await io.send(plan.pressAndMove)
    await io.sleep(holdMs)
    seen = await io.shot()
  } catch (error) {
    await lift(plan, io).catch(() => undefined)
    throw error
  }
  await lift(plan, io)
  return seen
}
