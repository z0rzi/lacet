import { watch } from '../watch'

const EVERY_MS = 15_000

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

describe('what stops a long command, watched for while it runs', () => {
  it('is looked for at each interval, and told once when it comes', async () => {
    let come: string | null = null
    const look = jest.fn(async () => come)
    const told = jest.fn()
    const watching = watch(look, told, EVERY_MS)
    await jest.advanceTimersByTimeAsync(2 * EVERY_MS)
    expect(look).toHaveBeenCalledTimes(2)
    expect(told).not.toHaveBeenCalled()
    come = 'the owner is back'
    await jest.advanceTimersByTimeAsync(3 * EVERY_MS)
    expect(told).toHaveBeenCalledTimes(1)
    await expect(watching.end()).resolves.toBe('the owner is back')
  })

  it('is looked for once more at the end, and never after', async () => {
    let come: string | null = null
    const look = jest.fn(async () => come)
    const told = jest.fn()
    const watching = watch(look, told, EVERY_MS)
    come = 'the owner is back'
    await expect(watching.end()).resolves.toBe('the owner is back')
    await jest.advanceTimersByTimeAsync(3 * EVERY_MS)
    expect(look).toHaveBeenCalledTimes(1)
    expect(told).not.toHaveBeenCalled()
  })

  it('never has two looks under way, and goes on after one that fails', async () => {
    const looks: { resolve(come: string | null): void; reject(error: Error): void }[] = []
    const watching = watch(() => new Promise<string | null>((resolve, reject) => looks.push({ resolve, reject })), jest.fn(), EVERY_MS)
    await jest.advanceTimersByTimeAsync(3 * EVERY_MS)
    expect(looks).toHaveLength(1)
    looks[0].reject(new Error('adb failed'))
    await jest.advanceTimersByTimeAsync(EVERY_MS)
    expect(looks).toHaveLength(2)
    const ended = watching.end()
    looks[1].resolve(null)
    await jest.advanceTimersByTimeAsync(0)
    looks[2].resolve(null)
    await expect(ended).resolves.toBeNull()
  })
})
