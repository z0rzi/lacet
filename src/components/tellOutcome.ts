// A change the walker asked for, and what they are told of it: `failed` when it rejects, the change
// having logged its failure itself, else what `done` makes of its answer.
export async function tellOutcome<T>(
  change: () => Promise<T>,
  tell: { failed: () => void; done: (answer: T) => void },
): Promise<void> {
  let answer: T
  try {
    answer = await change()
  } catch {
    tell.failed()
    return
  }
  tell.done(answer)
}
