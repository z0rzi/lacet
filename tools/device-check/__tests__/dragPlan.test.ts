import { planDrag } from '../dragPlan'

const display = { width: 1080, height: 2400 }

describe('planDrag', () => {
  it('puts the finger down at the first point, moves it to the second in ten even steps and leaves it there', () => {
    const { pressAndMove } = planDrag({ x: 200, y: 1800 }, { x: 800, y: 1790 }, display)
    expect(pressAndMove.split(' && ')).toEqual([
      'input motionevent DOWN 200 1800',
      'input motionevent MOVE 260 1799',
      'input motionevent MOVE 320 1798',
      'input motionevent MOVE 380 1797',
      'input motionevent MOVE 440 1796',
      'input motionevent MOVE 500 1795',
      'input motionevent MOVE 560 1794',
      'input motionevent MOVE 620 1793',
      'input motionevent MOVE 680 1792',
      'input motionevent MOVE 740 1791',
      'input motionevent MOVE 800 1790',
    ])
  })

  it('lifts it at the second point', () => {
    expect(planDrag({ x: 200, y: 1800 }, { x: 800, y: 1790 }, display).lift).toBe('input motionevent UP 800 1790')
  })

  it('refuses a drag that starts or ends off the screen', () => {
    expect(() => planDrag({ x: 1080, y: 1800 }, { x: 800, y: 1800 }, display)).toThrow('1080,1800 is off the screen (1080x2400)')
    expect(() => planDrag({ x: 200, y: 1800 }, { x: 800, y: 2400 }, display)).toThrow('800,2400 is off the screen (1080x2400)')
  })
})
