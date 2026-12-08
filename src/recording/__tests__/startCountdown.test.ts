import { startCountdown } from '../startCountdown'

describe('startCountdown', () => {
  it('is empty when the sheet is presented, and says nothing to start', () => {
    expect(startCountdown(0, false)).toEqual({ progress: 0, due: false })
  })

  it('fills over 4 s', () => {
    expect(startCountdown(1000, false)).toEqual({ progress: 0.25, due: false })
    expect(startCountdown(3000, false)).toEqual({ progress: 0.75, due: false })
    expect(startCountdown(3999, false).due).toBe(false)
  })

  it('is full at 4 s and says to start', () => {
    expect(startCountdown(4000, false)).toEqual({ progress: 1, due: true })
  })

  it('stays full past 4 s', () => {
    expect(startCountdown(9000, false)).toEqual({ progress: 1, due: true })
  })

  it('is empty, never due, once a sport is touched, whatever the time', () => {
    for (const elapsed of [0, 1500, 4000, 60000]) expect(startCountdown(elapsed, true)).toEqual({ progress: 0, due: false })
  })

  it('reads a clock that went back as no time elapsed', () => {
    expect(startCountdown(-500, false)).toEqual({ progress: 0, due: false })
  })
})
