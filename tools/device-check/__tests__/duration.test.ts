import { checkWholeMs, seconds } from '../duration'

describe('checkWholeMs', () => {
  it.each([0, 250, 500])('takes %i ms within 0 to 500', (ms) => {
    expect(() => checkWholeMs('--hold', ms, 0, 500)).not.toThrow()
  })

  it.each([-1, 501, 2.5, NaN])('refuses %s ms, naming the option and its bounds', (ms) => {
    expect(() => checkWholeMs('--hold', ms, 0, 500)).toThrow('--hold must be a whole number of milliseconds from 0 to 500')
  })
})

describe('seconds', () => {
  it('prints milliseconds as seconds to the hundredth', () => {
    expect(seconds(2456)).toBe('2.46 s')
    expect(seconds(0)).toBe('0.00 s')
  })
})
