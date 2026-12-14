import { findFeatureFolderViolations } from '../featureFolders'
import { collectSourceFiles, SourceFile } from '../sourceScan'

const wellFormed: SourceFile[] = [
  { path: 'src/features/feature.ts', content: 'export interface FeatureDeclaration {}' },
  {
    path: 'src/features/index.ts',
    content: "import { effort } from './effort/effort'\nimport { people } from './people/people'\nexport { EFFORTS, type Effort } from './effort/effort'",
  },
  { path: 'src/features/components.ts', content: "import { FEATURES } from '.'\nimport { peopleComponents } from './people/components'" },
  { path: 'src/features/effort/effort.ts', content: "import type { FeatureDeclaration } from '../feature'" },
  { path: 'src/features/people/people.ts', content: "import type { FeatureDeclaration } from '../feature'" },
  { path: 'src/features/people/components.ts', content: "import { PeoplePage } from './PeoplePage'" },
  { path: 'src/features/people/PeoplePage.tsx', content: "import type { FeaturePageProps } from '../feature'" },
  {
    path: 'app/settings/[feature].tsx',
    content: "import { featurePage } from '../../src/features/components'\nimport type { FeaturePageProps } from '../../src/features/feature'",
  },
  { path: 'src/settings/preferencesStore.ts', content: "import { FEATURES } from '../features'" },
]

const withFile = (path: string, content: string): SourceFile[] => [...wellFormed.filter((f) => f.path !== path), { path, content }]

const found = (files: SourceFile[]) => findFeatureFolderViolations(files).map((v) => [v.file, v.target])

const reportOf = (files: SourceFile[]) =>
  findFeatureFolderViolations(files)
    .map((v) => `  ${v.file} imports ${v.target}\n    -> ${v.instead}`)
    .join('\n')

describe("a feature's folder is closed to all but the two lists", () => {
  test('no source file reaches into a feature folder', () => {
    const report = reportOf(collectSourceFiles())
    expect(report === '' ? '' : `\nFeature folder violations:\n${report}\n`).toBe('')
  })

  test('passes the two lists, the files of one folder importing each other, and anyone importing the shared files', () => {
    expect(found(wellFormed)).toEqual([])
  })

  test("flags a screen importing a file of a feature's folder", () => {
    const files = withFile('app/people.tsx', "import { PeoplePage } from '../src/features/people/PeoplePage'")
    expect(found(files)).toEqual([['app/people.tsx', 'src/features/people/PeoplePage.tsx']])
  })

  test('flags a type-only import, and one through the @/ alias', () => {
    const files = [
      ...withFile('src/trails/TrailForm.tsx', "import type { people } from '../features/people/people'"),
      { path: 'src/map/a.ts', content: "import { type Effort } from '@/features/effort/effort'" },
    ]
    expect(found(files)).toEqual([
      ['src/trails/TrailForm.tsx', 'src/features/people/people.ts'],
      ['src/map/a.ts', 'src/features/effort/effort.ts'],
    ])
  })

  test("flags a feature importing another feature's folder", () => {
    const files = withFile('src/features/effort/effort.ts', "import { people } from '../people/people'")
    expect(found(files)).toEqual([['src/features/effort/effort.ts', 'src/features/people/people.ts']])
  })

  test('flags a shared file of the features directory that is not a list', () => {
    const files = withFile('src/features/feature.ts', "import type { Effort } from './effort/effort'")
    expect(found(files)).toEqual([['src/features/feature.ts', 'src/features/effort/effort.ts']])
  })

  test('reports the importing file, the file imported and the way to go instead', () => {
    const screen = reportOf(withFile('app/people.tsx', "import { PeoplePage } from '../src/features/people/PeoplePage'"))
    expect(screen).toContain('app/people.tsx imports src/features/people/PeoplePage.tsx')
    expect(screen).toMatch(/-> .*src\/features\/index\.ts.*src\/features\/components\.ts/)

    const declaration = reportOf(withFile('src/features/effort/effort.ts', "import { people } from '../people/people'"))
    expect(declaration).toContain('src/features/effort/effort.ts imports src/features/people/people.ts')
    expect(declaration).toMatch(/-> .*shared type leaf/)

    const leaf = reportOf(withFile('src/features/feature.ts', "import type { Effort } from './effort/effort'"))
    expect(leaf).toMatch(/-> .*shared type leaf, never through the list/)
  })
})
