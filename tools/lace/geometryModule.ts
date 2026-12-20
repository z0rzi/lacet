import type { LaceGeometry } from '../../src/lace/types'

const fields = (of: object, indent: string): string =>
  Object.entries(of)
    .map(([name, value]) => {
      if (typeof value === 'object') return `${indent}${name}: {\n${fields(value, `${indent}  `)}\n${indent}},`
      return `${indent}${name}: ${typeof value === 'string' ? `'${value}'` : value},`
    })
    .join('\n')

// The lace as a module: app.config.ts takes its colours from it, and the tests the whole drawing.
export function geometryModule(geometry: LaceGeometry, drawingPath: string): string {
  return `// Made from ${drawingPath} by \`npm run lace\`: change the drawing, then run it.
import type { LaceGeometry } from './types'

export const LACE: LaceGeometry = {
${fields(geometry, '  ')}
}
`
}
