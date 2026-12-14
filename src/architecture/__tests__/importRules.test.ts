import { IMPORT_RULES, findImportRuleViolations } from '../importRules'
import { collectSourceFiles } from '../sourceScan'

describe('directory import rules', () => {
  test('no source file reaches across a banned boundary', () => {
    const violations = findImportRuleViolations(collectSourceFiles(), IMPORT_RULES)
    const report = violations
      .map((v) => `  ${v.file} imports "${v.mustNotImport}"\n    -> ${v.rationale}`)
      .join('\n')
    expect(violations.length === 0 ? '' : `\nImport rule violations:\n${report}\n`).toBe('')
  })

  test('flags the data layer reading a display preference', () => {
    const files = [
      { path: 'src/data/geo/metrics.ts', content: "import { usePreferencesStore } from '../../settings/preferencesStore'" },
    ]
    expect(findImportRuleViolations(files)).toHaveLength(1)
  })

  test('flags the data layer reaching for a unit formatter', () => {
    const files = [
      { path: 'src/data/geo/metrics.ts', content: "import { formatDistance } from '../../format/units'" },
    ]
    expect(findImportRuleViolations(files)).toHaveLength(1)
  })

  test.each([
    ['react', "import { useMemo } from 'react'"],
    ['react', "import { jsx } from 'react/jsx-runtime'"],
    ['react-native', "import { useWindowDimensions } from 'react-native'"],
    ['theme/useTheme', "import { useTheme } from '../theme/useTheme'"],
    ['zustand', "import { create } from 'zustand'"],
    ['zustand', "import { createStore } from 'zustand/vanilla'"],
    ['settings/preferencesStore', "import { usePreferencesStore } from '../settings/preferencesStore'"],
    ['/store', "import { useMapStore } from '../store/mapStore'"],
  ])('flags the elevation module importing %s: %s', (mustNotImport, content) => {
    expect(findImportRuleViolations([{ path: 'src/elevation/profile.ts', content }])).toEqual([
      expect.objectContaining({ file: 'src/elevation/profile.ts', mustNotImport }),
    ])
  })

  test('allows the same import outside the governed directory', () => {
    const files = [
      { path: 'src/map/useRouteDisplay.ts', content: "import { usePreferencesStore } from '../settings/preferencesStore'" },
    ]
    expect(findImportRuleViolations(files)).toHaveLength(0)
  })

  test('ignores the module name in comments or strings', () => {
    const files = [
      { path: 'src/data/geo/metrics.ts', content: "// never read settings/preferencesStore here\nconst x = 'settings/preferencesStore'" },
    ]
    expect(findImportRuleViolations(files)).toHaveLength(0)
  })
})
