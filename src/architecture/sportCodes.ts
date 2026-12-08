import { SPORT_CODES } from '../sport/sport'
import { SourceFile } from './sourceScan'
import { blankComments, lineAt } from './sourceText'

// A sport is read as values, never as an identity (docs/adr/0005): outside the sport module no code
// compares a value to a sport's code or switches on one. The codes are the module's own list, so a
// sport added there is guarded from its first line.
export interface SportCodeComparison {
  file: string
  line: number
  expression: string
}

const SPORT_MODULE = 'src/sport/'

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// A code is a quoted literal, or the module's constant that names one. `n` numbers the quote's
// capture group, one per alternative.
const code = (n: number) => `(?:(['"\`])(?:${SPORT_CODES.map(escape).join('|')})\\${n}|\\bDEFAULT_SPORT\\b)`
const OPERATOR = '(?:===|!==|==|!=)'
const COMPARISON = new RegExp(
  [`${OPERATOR}\\s*${code(1)}`, `${code(2)}\\s*${OPERATOR}`, `\\bcase\\s+${code(3)}\\s*:`].join('|'),
  'g',
)

export function findSportCodeComparisons(files: SourceFile[]): SportCodeComparison[] {
  const found: SportCodeComparison[] = []
  for (const file of files) {
    if (file.path.startsWith(SPORT_MODULE)) continue
    const text = blankComments(file.content)
    for (const match of text.matchAll(COMPARISON)) {
      found.push({ file: file.path, line: lineAt(text, match.index), expression: match[0] })
    }
  }
  return found
}
