import { holdDrag, type DragIo } from '../holdDrag'

const plan = { pressAndMove: 'press', lift: 'lift' }

// The phone under the finger: what happened to it, in order, each step failing when told to.
function phone(failing: Partial<Record<'front' | 'press' | 'shot' | 'lift', Error>> = {}) {
  const happened: string[] = []
  const reported: string[] = []
  const step = (name: 'front' | 'press' | 'shot' | 'lift') => {
    happened.push(name)
    const error = failing[name]
    if (error) throw error
  }
  const io: DragIo = {
    requireFront: async () => step('front'),
    send: async (script) => step(script === 'press' ? 'press' : 'lift'),
    sleep: async (ms) => {
      happened.push(`${ms} ms`)
    },
    shot: async () => {
      step('shot')
      return 'read: 01-scrub.half.png'
    },
    report: (text) => reported.push(text),
  }
  return { io, happened, reported }
}

describe('holdDrag', () => {
  it('takes the shot after the hold, the finger still down, then lifts it', async () => {
    const { io, happened } = phone()
    await expect(holdDrag(plan, 500, io)).resolves.toBe('read: 01-scrub.half.png')
    expect(happened).toEqual(['front', 'press', '500 ms', 'shot', 'lift'])
  })

  it('sends no gesture when another app is in front', async () => {
    const { io, happened } = phone({ front: new Error('another app is in front') })
    await expect(holdDrag(plan, 500, io)).rejects.toThrow('another app is in front')
    expect(happened).toEqual(['front'])
  })

  it('lifts the finger when the shot fails, and fails with its reason', async () => {
    const { io, happened } = phone({ shot: new Error('the reader failed') })
    await expect(holdDrag(plan, 500, io)).rejects.toThrow('the reader failed')
    expect(happened.at(-1)).toBe('lift')
  })

  it('lifts the finger when the drag was cut off on its way', async () => {
    const { io, happened } = phone({ press: new Error('input failed') })
    await expect(holdDrag(plan, 500, io)).rejects.toThrow('input failed')
    expect(happened).toEqual(['front', 'press', 'lift'])
  })

  it('keeps the first reason when the lift fails after it, and says the finger may still be down', async () => {
    const { io, reported } = phone({ shot: new Error('the reader failed'), lift: new Error('no lift') })
    await expect(holdDrag(plan, 500, io)).rejects.toThrow('the reader failed')
    expect(reported).toEqual(['the finger may still be down: no lift'])
  })

  it('fails when only the lift does', async () => {
    const { io, reported } = phone({ lift: new Error('no lift') })
    await expect(holdDrag(plan, 500, io)).rejects.toThrow('no lift')
    expect(reported).toEqual(['the finger may still be down: no lift'])
  })
})
