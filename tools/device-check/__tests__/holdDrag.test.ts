import { holdDrag, type DragIo } from '../holdDrag'

type Step = 'front' | 'press' | 'copy' | 'shot' | 'lift'

// The phone under the finger: what happened to it, in order, each step failing when told to.
function phone(failing: Partial<Record<Step, Error>> = {}) {
  const happened: string[] = []
  const step = (name: Step) => async () => {
    happened.push(name)
    const error = failing[name]
    if (error) throw error
  }
  const io: DragIo = {
    requireFront: step('front'),
    pressAndMove: step('press'),
    lift: step('lift'),
    sleep: async (ms) => void happened.push(`${ms} ms`),
    requireCopy: step('copy'),
    shot: async () => {
      await step('shot')()
      return 'read: 01-scrub.half.png'
    },
  }
  return { io, happened }
}

describe('holdDrag', () => {
  it('takes the shot after the hold, the finger still down, then lifts it', async () => {
    const { io, happened } = phone()
    await expect(holdDrag(500, io)).resolves.toBe('read: 01-scrub.half.png')
    expect(happened).toEqual(['front', 'press', '500 ms', 'copy', 'shot', 'lift'])
  })

  it('sends no gesture when another app is in front', async () => {
    const { io, happened } = phone({ front: new Error('another app is in front') })
    await expect(holdDrag(500, io)).rejects.toThrow('another app is in front')
    expect(happened).toEqual(['front'])
  })

  it('holds nothing after a drag that failed, whose finger is up', async () => {
    const { io, happened } = phone({ press: new Error('input failed') })
    await expect(holdDrag(500, io)).rejects.toThrow('input failed')
    expect(happened).toEqual(['front', 'press'])
  })

  it('takes no shot once the app left the copy, and lifts the finger', async () => {
    const { io, happened } = phone({ copy: new Error('the owner took the phone back') })
    await expect(holdDrag(500, io)).rejects.toThrow('the owner took the phone back')
    expect(happened).toEqual(['front', 'press', '500 ms', 'copy', 'lift'])
  })

  it('lifts the finger when the shot fails, and fails with its reason though the lift fails too', async () => {
    const { io, happened } = phone({ shot: new Error('the reader failed'), lift: new Error('no lift') })
    await expect(holdDrag(500, io)).rejects.toThrow('the reader failed')
    expect(happened.at(-1)).toBe('lift')
  })

  it('fails when only the lift does', async () => {
    const { io } = phone({ lift: new Error('no lift') })
    await expect(holdDrag(500, io)).rejects.toThrow('no lift')
  })
})
