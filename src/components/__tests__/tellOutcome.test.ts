import { tellOutcome } from '../tellOutcome'

describe('a change the walker asked for', () => {
  test('that succeeds tells what its answer makes of it, and not a failure', async () => {
    const failed = jest.fn()
    const done = jest.fn()
    await tellOutcome(async () => 3, { failed, done })
    expect(done).toHaveBeenCalledWith(3)
    expect(failed).not.toHaveBeenCalled()
  })

  test('that fails tells the failure, and settles', async () => {
    const failed = jest.fn()
    const done = jest.fn()
    await expect(tellOutcome(() => Promise.reject(new Error('disk')), { failed, done })).resolves.toBeUndefined()
    expect(failed).toHaveBeenCalledTimes(1)
    expect(done).not.toHaveBeenCalled()
  })

  test('whose telling throws is not told as failed', async () => {
    const failed = jest.fn()
    const done = () => {
      throw new Error('toast')
    }
    await expect(tellOutcome(async () => 1, { failed, done })).rejects.toThrow('toast')
    expect(failed).not.toHaveBeenCalled()
  })
})
