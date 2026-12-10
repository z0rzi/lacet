import { isNameSelected, toggledName, withName } from '../selection'

describe('a selection of names, one per key', () => {
  test('holds a name whose key one of its names has', () => {
    expect(isNameSelected(['Ana', 'Zoé'], 'ZOÉ')).toBe(true)
    expect(isNameSelected(['Ana'], 'Anna')).toBe(false)
  })

  test('a toggled name is added at the end, or removed whatever its case', () => {
    expect(toggledName(['Ana'], 'Ben')).toEqual(['Ana', 'Ben'])
    expect(toggledName(['Ana', 'Ben'], 'ana')).toEqual(['Ben'])
  })

  test('with a name already there, by key, is the same selection', () => {
    expect(withName(['Ana'], 'Ben')).toEqual(['Ana', 'Ben'])
    const selection = ['Ana', 'Zoé']
    expect(withName(selection, 'zoé')).toBe(selection)
  })
})
