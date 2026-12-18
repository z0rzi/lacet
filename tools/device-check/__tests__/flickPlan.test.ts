import { DEFAULT_FLICK_MS, checkFlickMs, planFlick } from '../flickPlan'

const display = { width: 1080, height: 2400 }

describe('planFlick', () => {
  it('swipes from the first point to the second in the time given', () => {
    expect(planFlick({ x: 540, y: 1300 }, { x: 540, y: 2100 }, DEFAULT_FLICK_MS, display)).toBe('input swipe 540 1300 540 2100 80')
  })

  it('refuses a flick that starts or ends off the screen', () => {
    expect(() => planFlick({ x: 540, y: 2400 }, { x: 540, y: 2100 }, 80, display)).toThrow('540,2400 is off the screen (1080x2400)')
    expect(() => planFlick({ x: 540, y: 1300 }, { x: -1, y: 2100 }, 80, display)).toThrow('-1,2100 is off the screen (1080x2400)')
  })
})

describe('checkFlickMs', () => {
  it.each([10, 80, 500])('takes %i ms', (ms) => {
    expect(() => checkFlickMs(ms)).not.toThrow()
  })

  it.each([9, 501, 80.5, NaN])('refuses %s ms', (ms) => {
    expect(() => checkFlickMs(ms)).toThrow('--ms must be a whole number of milliseconds from 10 to 500')
  })
})
