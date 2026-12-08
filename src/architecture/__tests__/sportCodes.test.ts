import { collectSourceFiles } from '../sourceScan'
import { findSportCodeComparisons } from '../sportCodes'

const file = (content: string, path = 'src/recording/x.ts') => [{ path, content }]

describe('no code compares a value to a sport code (ADR 0005)', () => {
  test('no file outside the sport module compares to a sport code or switches on one', () => {
    const report = findSportCodeComparisons(collectSourceFiles())
      .map((f) => `  ${f.file}:${f.line} ${f.expression} -> read the value the sport carries (src/sport/sport.ts) instead`)
      .join('\n')
    expect(report === '' ? '' : `\nSport code comparisons:\n${report}\n`).toBe('')
  })

  test('flags an equality to a code, on the line it sits', () => {
    expect(findSportCodeComparisons(file("const a = 1\nif (session.sport === 'ride') return null"))).toEqual([
      { file: 'src/recording/x.ts', line: 2, expression: "=== 'ride'" },
    ])
  })

  test('flags an inequality, a loose comparison and a code on the left, in any quotes', () => {
    const found = findSportCodeComparisons(file([
      'const a = sport !== "trail-run"',
      'const b = sport == `walk`',
      "const c = 'run' != sport",
    ].join('\n')))
    expect(found.map((f) => f.expression)).toEqual(['!== "trail-run"', '== `walk`', "'run' !="])
  })

  test('flags a switch on a code', () => {
    const found = findSportCodeComparisons(file("switch (sport) {\n  case 'hike':\n    return 1\n}"))
    expect(found).toEqual([{ file: 'src/recording/x.ts', line: 2, expression: "case 'hike':" }])
  })

  test("flags a comparison to the module's default sport", () => {
    const found = findSportCodeComparisons(file('if (sport === DEFAULT_SPORT) return\nif (DEFAULT_SPORT !== s) return\ncase DEFAULT_SPORT:'))
    expect(found.map((f) => f.expression)).toEqual(['=== DEFAULT_SPORT', 'DEFAULT_SPORT !==', 'case DEFAULT_SPORT:'])
  })

  test('passes the sport module itself', () => {
    expect(findSportCodeComparisons(file("if (sport === 'ride') return null", 'src/sport/sport.ts'))).toEqual([])
  })

  test('passes a string that only starts with a code, and a value that is not one', () => {
    const files = file("if (mode === 'pace') return\nif (kind === 'running') return\ncase 'riding':")
    expect(findSportCodeComparisons(files)).toEqual([])
  })

  test('passes a comparison in a comment', () => {
    expect(findSportCodeComparisons(file("// never sport === 'ride'\n/* case 'walk': */"))).toEqual([])
  })

  test('passes a code given as a value', () => {
    expect(findSportCodeComparisons(file("startSession(now, 'hike')\nconst s: Sport = 'ride'\nbegin({ sport: DEFAULT_SPORT })"))).toEqual([])
  })
})
