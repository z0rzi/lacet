import { isUiModule, reachFrom, runtimeImportGraph } from './runtimeReach'
import { SourceFile } from './sourceScan'

// The data layer computes and persists, and whoever reads it, its tests included, loads what it loads.
// How a field is asked and shown may reach it as data (labels, colours, icons' names), never as a
// component, a store, a feature's components file or the components list, which drag the screens, the
// stores and the database client in with them.
const DATA_LAYER = 'src/data/'

// The directories and files outside the data layer it may load at runtime, each for its reason. A new
// one is a deliberate entry here, never a way around a UI module, a store or a components file below.
const DATA_LAYER_MAY_REACH: { prefix: string; rationale: string }[] = [
  {
    prefix: 'src/features/',
    rationale:
      "The feature list and the declarations: what a feature is and how its fields are stored, as data the data layer reads. The folders also hold each feature's components and what they use: the never-reached rules below keep out the components and whatever reaches a UI module or a store.",
  },
  {
    prefix: 'src/fields/',
    rationale: "The field registry: the data layer reads and writes an activity's field values through its functions.",
  },
  {
    prefix: 'src/sport/',
    rationale: 'The sport module: the codes a sport is stored as, read when an activity is mapped.',
  },
  {
    prefix: 'src/checkHooks/chosenSide.ts',
    rationale:
      "The check hooks' choice of the side to open, which the data layer loads in a build made with their flag alone.",
  },
  {
    prefix: 'src/checkHooks/checkCopies.ts',
    rationale: 'What the check copies on the phone are, which that choice reads before the database opens.',
  },
]

const NEVER_REACHED = [
  { matches: isUiModule, label: 'a UI module' },
  { matches: (path: string) => path.startsWith('src/store/') || /Store\.tsx?$/.test(path), label: 'a store' },
  { matches: (path: string) => /^src\/features\/[^/]+\/components\.tsx?$/.test(path), label: "a feature's components file" },
  { matches: (path: string) => /^src\/features\/components\.tsx?$/.test(path), label: 'the components list' },
]

export interface DataLayerReachViolation {
  file: string
  chain: string[]
  reached: string
  reason: string
}

const violationReason = (path: string): string | null => {
  const never = NEVER_REACHED.find((rule) => rule.matches(path))
  if (never) return never.label
  if (path.startsWith(DATA_LAYER) || DATA_LAYER_MAY_REACH.some(({ prefix }) => path.startsWith(prefix))) return null
  return `under ${path.slice(0, path.lastIndexOf('/') + 1)}, outside the allow-list`
}

// Following runtime imports from every file of the data layer, what it reaches stays in the data layer
// or the allow-list, and is never UI, a store, a feature's components file or the components list.
// Each violation names the data-layer file the shortest chain to it leaves from; past a violation the
// walk stops.
export function findDataLayerReachViolations(files: SourceFile[]): DataLayerReachViolation[] {
  const starts = files.filter((f) => f.path.startsWith(DATA_LAYER)).map((f) => f.path)
  const reached = reachFrom(runtimeImportGraph(files), starts, (path) => violationReason(path) === null)
  const violations: DataLayerReachViolation[] = []
  for (const [path, chain] of reached) {
    const reason = violationReason(path)
    if (reason !== null) violations.push({ file: chain[0], chain, reached: path, reason })
  }
  return violations
}
