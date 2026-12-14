import { SourceFile } from './sourceScan'

// Directory-scoped import bans: one-way boundaries that are not native-SDK seams (see seams.ts)
// but still must not be crossed. Each rule names the directory it governs, the module that
// directory may not reach, its subpaths included, and why.
export interface ImportRule {
  within: string
  mustNotImport: string
  rationale: string
}

export const IMPORT_RULES: ImportRule[] = [
  {
    within: 'src/data/',
    mustNotImport: 'settings/preferencesStore',
    rationale:
      'Elevation smoothing is a display control for slope-band legibility. The gain/loss written to the database is computed with the fixed window in data/geo/elevationFilter and must never depend on a user setting.',
  },
  {
    within: 'src/data/',
    mustNotImport: 'format/units',
    rationale:
      'The data layer computes and persists; turning a value into a string for the screen is presentation. Formatters living in data/geo is what ARCH-1 was.',
  },
  {
    within: 'src/elevation/',
    mustNotImport: 'react',
    rationale:
      "The elevation module is computation the recording task loads with no screen. A component goes to its feature's folder, a hook to the code that uses it.",
  },
  {
    within: 'src/elevation/',
    mustNotImport: 'react-native',
    rationale:
      'The elevation module is computation the recording task loads with no screen. What the window or the system gives is read by the code that draws, and handed in as a value.',
  },
  {
    within: 'src/elevation/',
    mustNotImport: 'theme/useTheme',
    rationale:
      'A colour is worked out from the theme it is handed (slopeColour.ts takes the AppColors). The hook that reads the current theme belongs to the code that draws.',
  },
  {
    within: 'src/elevation/',
    mustNotImport: 'zustand',
    rationale:
      'The elevation module is computation over the inputs it is given: no app state lives in it or is read by it. A store goes to the shared stores, src/store.',
  },
  {
    within: 'src/elevation/',
    mustNotImport: 'settings/preferencesStore',
    rationale:
      "A preference is the caller's to read and hand in, as the map does the slope smoothing: the recording task and every feature then get the same result from the same inputs.",
  },
  {
    within: 'src/elevation/',
    mustNotImport: '/store',
    rationale:
      "What is selected, scrubbed or loaded is the caller's to read from the shared stores and hand in: the elevation module computes from its inputs alone.",
  },
]

export interface ImportRuleViolation {
  file: string
  mustNotImport: string
  rationale: string
}

const importPattern = (target: string): RegExp => {
  const t = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:from|import|require\\()\\s*['"][^'"]*${t}(?:/[^'"]*)?['"]`)
}

export function findImportRuleViolations(
  files: SourceFile[],
  rules: ImportRule[] = IMPORT_RULES,
): ImportRuleViolation[] {
  const violations: ImportRuleViolation[] = []
  for (const rule of rules) {
    const re = importPattern(rule.mustNotImport)
    for (const file of files) {
      if (!file.path.startsWith(rule.within)) continue
      if (re.test(file.content)) {
        violations.push({ file: file.path, mustNotImport: rule.mustNotImport, rationale: rule.rationale })
      }
    }
  }
  return violations
}
