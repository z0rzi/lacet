import { importSpecifiers, resolvedImportGraph } from './importResolution'
import { SourceFile } from './sourceScan'

// A feature's folder, src/features/<code>/, is open to its own files and to the two lists alone, type
// imports included. The shared files at the features directory's root are in no folder and stay open.
const FEATURE_LIST = 'src/features/index.ts'
const COMPONENTS_LIST = 'src/features/components.ts'
const LISTS = new Set([FEATURE_LIST, COMPONENTS_LIST])

const FOLDER = /^src\/features\/[^/]+\//

const folderOf = (path: string): string | null => path.match(FOLDER)?.[0] ?? null

const SHARED_BY_DECLARATIONS = 'what declarations share goes to a shared type leaf, never through the list'

const INSTEAD_OF_A_FOLDER = `take what the feature declares from the feature list (${FEATURE_LIST}) and what it draws from the components list (${COMPONENTS_LIST}), or move what is shared out of the folder, to the store or module it belongs with; ${SHARED_BY_DECLARATIONS}`

const INSTEAD_OF_ANOTHER_FEATURE = `take the other feature's data from the shared stores or the data layer, its switch from the feature list; ${SHARED_BY_DECLARATIONS}`

export interface FeatureFolderViolation {
  file: string
  target: string
  instead: string
}

export function findFeatureFolderViolations(files: SourceFile[]): FeatureFolderViolation[] {
  const violations: FeatureFolderViolation[] = []
  for (const [file, imports] of resolvedImportGraph(files, importSpecifiers)) {
    if (LISTS.has(file)) continue
    const own = folderOf(file)
    for (const { target } of imports) {
      const folder = target && folderOf(target)
      if (!folder || folder === own) continue
      violations.push({ file, target, instead: own ? INSTEAD_OF_ANOTHER_FEATURE : INSTEAD_OF_A_FOLDER })
    }
  }
  return violations
}
