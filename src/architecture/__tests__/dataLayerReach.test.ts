import { findDataLayerReachViolations } from '../dataLayerReach'
import { collectSourceFiles, SourceFile } from '../sourceScan'

const REPOSITORY = 'src/data/db/activitiesRepository.ts'
const REGISTRY = 'src/fields/fields.ts'
const DECLARATION = 'src/features/effort/effort.ts'

const wellFormed: SourceFile[] = [
  { path: REPOSITORY, content: "import { readFields } from '../../fields/fields'\nimport { rows } from './rows'" },
  { path: 'src/data/db/rows.ts', content: "import { drizzle } from 'drizzle-orm'" },
  { path: REGISTRY, content: "import { effort } from '../features/effort/effort'\nimport { someEnumField } from './enumValue'" },
  { path: 'src/fields/enumValue.ts', content: "import type { EnumField } from '../components/enumField'" },
  { path: DECLARATION, content: "export const effort = { code: 'effort' }" },
  { path: 'src/data/activities/mapping.ts', content: "import { sportOf } from '../../sport/sport'" },
  { path: 'src/sport/sport.ts', content: "import type { PaceSpeedMode } from '../settings/paceSpeedMode'" },
  { path: 'src/components/enumField.ts', content: '' },
  { path: 'src/components/EffortBadge.tsx', content: '' },
  { path: 'src/settings/paceSpeedMode.ts', content: '' },
  { path: 'src/store/activitiesStore.ts', content: "import { list } from '../data/db/activitiesRepository'\nimport { EffortBadge } from '../components/EffortBadge'" },
]

const withFile = (path: string, content: string): SourceFile[] => [
  ...wellFormed.filter((f) => f.path !== path),
  { path, content },
]

describe('the data layer loads no UI', () => {
  test('nothing the data layer reaches at runtime is UI, a store or outside the allow-list', () => {
    const report = findDataLayerReachViolations(collectSourceFiles())
      .map((v) => `  ${v.file} reaches ${v.reached}, ${v.reason}\n    through ${v.chain.join(' -> ')}`)
      .join('\n')
    const fix = 'take the value as data, or move the import out of what the data layer reads; the walk stops at each, so fixing one may reveal more past it'
    expect(report === '' ? '' : `\nThe data layer reaches beyond its line (${fix}):\n${report}\n`).toBe('')
  })

  test('passes a data layer reaching the field registry, the feature declarations and the sport module', () => {
    expect(findDataLayerReachViolations(wellFormed)).toEqual([])
  })

  test('flags a declaration that imports a component, naming the chain from the data-layer file', () => {
    const files = withFile(DECLARATION, "import { EffortBadge } from '../../components/EffortBadge'")
    expect(findDataLayerReachViolations(files)).toEqual([
      {
        file: REPOSITORY,
        chain: [REPOSITORY, REGISTRY, DECLARATION, 'src/components/EffortBadge.tsx'],
        reached: 'src/components/EffortBadge.tsx',
        reason: 'a UI module',
      },
    ])
  })

  test('flags a component reached through two hops past the data layer, naming both', () => {
    const files = withFile('src/fields/enumValue.ts', "import { EffortBadge } from '../components/EffortBadge'")
    expect(findDataLayerReachViolations(files)).toEqual([
      {
        file: REPOSITORY,
        chain: [REPOSITORY, REGISTRY, 'src/fields/enumValue.ts', 'src/components/EffortBadge.tsx'],
        reached: 'src/components/EffortBadge.tsx',
        reason: 'a UI module',
      },
    ])
  })

  test('flags a module in a directory outside the allow-list, naming the directory', () => {
    const files = withFile('src/sport/sport.ts', "import { PACE } from '../settings/paceSpeedMode'")
    expect(findDataLayerReachViolations(files)).toEqual([
      {
        file: 'src/data/activities/mapping.ts',
        chain: ['src/data/activities/mapping.ts', 'src/sport/sport.ts', 'src/settings/paceSpeedMode.ts'],
        reached: 'src/settings/paceSpeedMode.ts',
        reason: 'under src/settings/, outside the allow-list',
      },
    ])
  })

  test('flags a store and a feature components file, even inside the allow-list', () => {
    const files = withFile(REGISTRY, "import { people } from '../features/people/components'\nimport { useX } from '../features/xStore'")
    files.push({ path: 'src/features/people/components.ts', content: '' }, { path: 'src/features/xStore.ts', content: '' })
    expect(findDataLayerReachViolations(files).map((v) => [v.reached, v.reason])).toEqual([
      ['src/features/people/components.ts', "a feature's components file"],
      ['src/features/xStore.ts', 'a store'],
    ])
  })

  test('flags the components list', () => {
    const files = withFile(DECLARATION, "import { COMPONENTS } from '../components'")
    files.push({ path: 'src/features/components.ts', content: '' })
    expect(findDataLayerReachViolations(files).map((v) => [v.reached, v.reason])).toEqual([
      ['src/features/components.ts', 'the components list'],
    ])
  })

  test('stops at a violation: what lies past it is not reported again', () => {
    const files = withFile(DECLARATION, "import { list } from '../../store/activitiesStore'")
    expect(findDataLayerReachViolations(files).map((v) => v.reached)).toEqual(['src/store/activitiesStore.ts'])
  })

  test('a whole `import type` of a UI module loads nothing at runtime', () => {
    const files = withFile(DECLARATION, "import type { EffortBadgeProps } from '../../components/EffortBadge'\nexport const effort = {}")
    expect(findDataLayerReachViolations(files)).toEqual([])
  })
})
