import { createSerialQueue } from '../serialQueue'
import { turnWithin } from '../turnWithin'

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

describe('turnWithin', () => {
  it('runs the operation as a turn of the queue when the turn comes within the bound', async () => {
    const queue = createSerialQueue()
    const order: string[] = []
    let releaseEarlier!: () => void
    void queue(() => new Promise<void>((resolve) => { releaseEarlier = resolve }))
    const onLate = jest.fn()

    const bounded = turnWithin(queue, 5_000, async () => { order.push('operation'); return 'read' }, onLate)
    const later = queue(async () => { order.push('later') })
    await jest.advanceTimersByTimeAsync(1_000)
    releaseEarlier()
    await expect(bounded).resolves.toBe('read')
    await later
    await jest.advanceTimersByTimeAsync(10_000)

    expect(order).toEqual(['operation', 'later'])
    expect(onLate).not.toHaveBeenCalled()
  })

  it('runs the operation outside the queue once the bound passes, and its turn then does nothing', async () => {
    const queue = createSerialQueue()
    let releaseHung!: () => void
    void queue(() => new Promise<void>((resolve) => { releaseHung = resolve }))
    const operation = jest.fn(async () => 'read')
    const onLate = jest.fn()

    const bounded = turnWithin(queue, 5_000, operation, onLate)
    await jest.advanceTimersByTimeAsync(4_999)
    expect(operation).not.toHaveBeenCalled()
    await jest.advanceTimersByTimeAsync(1)
    await expect(bounded).resolves.toBe('read')
    expect(onLate).toHaveBeenCalledTimes(1)

    releaseHung()
    await expect(queue(async () => 'next')).resolves.toBe('next')
    expect(operation).toHaveBeenCalledTimes(1)
  })

  it('gives a rejection of the operation to its caller and leaves the queue usable', async () => {
    const queue = createSerialQueue()
    await expect(turnWithin(queue, 5_000, async () => { throw new Error('read failed') }, jest.fn())).rejects.toThrow('read failed')
    await expect(queue(async () => 'next')).resolves.toBe('next')
  })
})
