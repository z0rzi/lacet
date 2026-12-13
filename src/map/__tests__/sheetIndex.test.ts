import { sheetIsOpen, standingIndex } from '../sheetIndex'

// The sheet's live index: 0 at the collapsed snap point, 1 at the open one, past 1 while a drag
// over-pulls the open position, below 0 while one over-drags the collapsed position.
describe('sheetIsOpen', () => {
  test('a sheet at its collapsed position is collapsed', () => {
    expect(sheetIsOpen(0)).toBe(false)
  })
  test('a sheet over-dragged below its collapsed position is collapsed', () => {
    expect(sheetIsOpen(-0.2)).toBe(false)
  })
  test('a sheet within a hundredth of its collapsed position is collapsed', () => {
    expect(sheetIsOpen(0.01)).toBe(false)
  })
  test('a sheet at its open position is open', () => {
    expect(sheetIsOpen(1)).toBe(true)
  })
  test('a sheet over-pulled past its open position is open', () => {
    expect(sheetIsOpen(1.3)).toBe(true)
  })
  test('a sheet off its collapsed position, mid-drag or mid-animation, is open', () => {
    expect(sheetIsOpen(0.5)).toBe(true)
    expect(sheetIsOpen(0.02)).toBe(true)
  })
})

// Positions are the card's top edge, measured down from the container's top.
describe('standingIndex', () => {
  const detents = [706, 480]

  test('a card at rest on a snap point stands on it', () => {
    expect(standingIndex({ position: 706, detents, moving: false })).toBe(0)
    expect(standingIndex({ position: 480, detents, moving: false })).toBe(1)
  })
  test('a card passing over a snap point does not stand on it', () => {
    expect(standingIndex({ position: 480, detents, moving: true })).toBeNull()
  })
  test('a card between its snap points, or at one they have just left, stands on none', () => {
    expect(standingIndex({ position: 600, detents, moving: false })).toBeNull()
    expect(standingIndex({ position: 480, detents: [706, 360], moving: false })).toBeNull()
  })
  test('a sheet that has not laid out stands on none', () => {
    expect(standingIndex({ position: 2400, detents: undefined, moving: false })).toBeNull()
  })
})
