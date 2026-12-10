import { byNameKey, distinctNames, nameKey, nameWithKey } from '../nameKey'

describe('the matching key of a name', () => {
  test('ignores case and the spaces around the name', () => {
    expect(nameKey('  Ana ')).toBe(nameKey('ana'))
    expect(nameKey('ANA')).toBe('ana')
  })

  test('folds accented capitals: "Élodie" and "élodie" share a key', () => {
    expect(nameKey('Élodie')).toBe(nameKey('élodie'))
  })

  test('a decomposed "É" shares the key of the composed one', () => {
    const decomposed = 'Élodie'
    expect(decomposed).not.toBe('Élodie')
    expect(nameKey(decomposed)).toBe(nameKey('Élodie'))
  })

  test('tells different names apart', () => {
    expect(nameKey('Ana')).not.toBe(nameKey('Anna'))
  })
})

describe('the distinct names of a list', () => {
  test('keeps one name per key, the first spelling, trimmed', () => {
    expect(distinctNames([' Ana ', 'Ben', 'ana', 'BEN', 'Zoé'])).toEqual(['Ana', 'Ben', 'Zoé'])
  })

  test('drops a blank name', () => {
    expect(distinctNames(['', '   ', 'Ana'])).toEqual(['Ana'])
  })
})

describe('names in key order', () => {
  test('sorts by key, case aside, an accented initial among its letter', () => {
    expect(['Zoé', 'ben', 'Élodie', 'Fred', 'Ana'].sort(byNameKey)).toEqual(['Ana', 'ben', 'Élodie', 'Fred', 'Zoé'])
  })
})

describe('the name of a list with the key of another', () => {
  test("is the list's own spelling of that name", () => {
    expect(nameWithKey(['Ana', 'Zoé'], ' zoé ')).toBe('Zoé')
  })

  test('is none when no name of the list has the key', () => {
    expect(nameWithKey(['Ana'], 'Anna')).toBeUndefined()
  })
})
