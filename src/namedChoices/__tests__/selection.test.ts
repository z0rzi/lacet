import { isNameSelected, toggledName, withName, withNameChanged } from '../selection'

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

  test('a name changed keeps its place under the new one, whatever case it was selected in', () => {
    expect(withNameChanged(['Ana', 'Zoé', 'Ben'], 'ZOÉ', 'Chloé')).toEqual(['Ana', 'Chloé', 'Ben'])
    expect(withNameChanged(['ana'], 'Ana', 'Ana')).toEqual(['Ana'])
  })

  test('a name changed into one already selected leaves that one, once', () => {
    expect(withNameChanged(['Anna', 'Ben', 'Ana'], 'Anna', 'ana')).toEqual(['Ben', 'Ana'])
  })

  test('a name changed that is not selected selects nothing', () => {
    const selection = ['Ana']
    expect(withNameChanged(selection, 'Ben', 'Benoît')).toBe(selection)
  })
})
