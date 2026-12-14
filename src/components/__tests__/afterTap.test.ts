import { afterTap } from '../afterTap'

describe('a tap on a value of a choice', () => {
  test('with nothing chosen, chooses the value tapped', () => {
    expect(afterTap(null, 4)).toBe(4)
    expect(afterTap(null, 'rain')).toBe('rain')
  })

  test('on the value chosen, clears the choice', () => {
    expect(afterTap(4, 4)).toBeNull()
    expect(afterTap('rain', 'rain')).toBeNull()
  })

  test('on another value, chooses it instead', () => {
    expect(afterTap(4, 2)).toBe(2)
    expect(afterTap('rain', 'snow')).toBe('snow')
  })
})
