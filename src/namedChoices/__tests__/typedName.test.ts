import { nameMeant, namesStartingWith } from '../typedName'

describe('what a typed name means', () => {
  const known = ['Ana', 'Ben', 'Élodie']

  test('a blank name means nothing', () => {
    expect(nameMeant('', known, [])).toBeNull()
    expect(nameMeant('   ', known, [])).toBeNull()
  })

  test('"ana" means the known "Ana", in its spelling', () => {
    expect(nameMeant('ana', known, [])).toBe('Ana')
    expect(nameMeant('  ÉLODIE ', known, [])).toBe('Élodie')
  })

  test('"zoé" means a "Zoé" just added to the selection', () => {
    expect(nameMeant('zoé', known, ['Ben', 'Zoé'])).toBe('Zoé')
  })

  test('anything else is a new name, trimmed', () => {
    expect(nameMeant('  Cleo ', known, ['Zoé'])).toBe('Cleo')
    expect(nameMeant('Anna', known, [])).toBe('Anna')
  })
})

describe('the names suggested for a typed one', () => {
  const known = ['Ana', 'Anna', 'Ben', 'Élodie']

  test('are the known names whose key starts with the typed one', () => {
    expect(namesStartingWith('an', known)).toEqual(['Ana', 'Anna'])
    expect(namesStartingWith(' ANN', known)).toEqual(['Anna'])
    expect(namesStartingWith('é', known)).toEqual(['Élodie'])
    expect(namesStartingWith('Cl', known)).toEqual([])
  })

  test('none for a blank name', () => {
    expect(namesStartingWith('  ', known)).toEqual([])
  })
})
