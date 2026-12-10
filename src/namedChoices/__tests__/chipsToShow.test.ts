import { chipsToShow } from '../chipsToShow'

const DAY = 86_400_000
const NOW = Date.UTC(2026, 11, 9, 12)

const daysAgo = (...days: number[]) => days.map((d) => NOW - d * DAY)

const named = (name: string, ...days: number[]) => ({ name, activityStarts: daysAgo(...days) })

describe('the chips to show', () => {
  // A, B and C went out last; D to G often in the last 60 days; H to N not for 60 days or never.
  const FOURTEEN = [
    named('Hugo', 70, 71, 72, 73, 74, 75, 76, 77, 78),
    named('Ana', 1),
    named('Dan', 4, 5, 6, 7, 8),
    named('Ines', 100),
    named('Ben', 2),
    named('Eva', 9, 10, 11, 12),
    named('Jo', 200),
    named('Cleo', 3),
    named('Fred', 13, 14, 15),
    named('Kim'),
    named('Gus', 59),
    named('Lou', 300),
    named('Max', 400),
    named('Ned'),
  ]

  test('14 names give 10 chips: the 3 last used, then by uses in the last 60 days, then the names unused for 60 days', () => {
    expect(chipsToShow(FOURTEEN, [], NOW)).toEqual(['Ana', 'Ben', 'Cleo', 'Dan', 'Eva', 'Fred', 'Gus', 'Hugo', 'Ines', 'Jo'])
  })

  test('a use older than 60 days does not count: one use in the window comes before nine older ones', () => {
    expect(chipsToShow([named('Hugo', 61, 62, 63, 64, 65, 66, 67, 68, 69), named('Gus', 59), ...threeLast()], [], NOW).slice(3)).toEqual([
      'Gus',
      'Hugo',
    ])
  })

  test('names with as many uses in the window come by last use, then by key', () => {
    const names = [named('Zed', 10, 20), named('yan', 5, 30), named('Xia', 10, 20), ...threeLast()]
    expect(chipsToShow(names, [], NOW).slice(3)).toEqual(['yan', 'Xia', 'Zed'])
  })

  test('names sharing a last date and a count come in key order, the same on every call', () => {
    const group = [named('Zoé', 1), named('bob', 1), named('Élodie', 1), named('Amir', 1)]
    const first = chipsToShow(group, [], NOW)
    expect(first).toEqual(['Amir', 'bob', 'Élodie', 'Zoé'])
    expect(chipsToShow([...group].reverse(), [], NOW)).toEqual(first)
  })

  test('among the names used last, the one used most in the window comes first', () => {
    expect(chipsToShow([named('Ana', 1), named('Ben', 1, 2, 3)], [], NOW)).toEqual(['Ben', 'Ana'])
  })

  test('a name used only on the last activity is among the first three, alone or with two others', () => {
    const regulars = FOURTEEN.filter((n) => !['Ana', 'Ben', 'Cleo'].includes(n.name))
    expect(chipsToShow([...regulars, named('Zoé', 0.5)], [], NOW).slice(0, 3)).toContain('Zoé')
    const outing = [named('Zoé', 0.5), named('Yves', 0.5), named('Xavi', 0.5)]
    expect(chipsToShow([...regulars, ...outing], [], NOW).slice(0, 3).sort()).toEqual(['Xavi', 'Yves', 'Zoé'])
  })

  test('a selected name outside the 10 is shown after them', () => {
    expect(chipsToShow(FOURTEEN, ['Max', 'Ana'], NOW)).toEqual([
      'Ana', 'Ben', 'Cleo', 'Dan', 'Eva', 'Fred', 'Gus', 'Hugo', 'Ines', 'Jo', 'Max',
    ])
  })

  test('a selected new name is shown, and a selected name is shown once whatever its case', () => {
    expect(chipsToShow([named('Ana', 1)], ['Zoé', 'ana'], NOW)).toEqual(['Ana', 'Zoé'])
  })

  test('no name and no selection give no chip', () => {
    expect(chipsToShow([], [], NOW)).toEqual([])
  })
})

function threeLast() {
  return [named('Ana', 0.1), named('Ben', 0.2), named('Cleo', 0.3)]
}
