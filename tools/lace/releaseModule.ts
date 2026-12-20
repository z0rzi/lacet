import { launchSequence } from '../../src/lace/motion'
import type { LaceGeometry } from '../../src/lace/types'

// The one number of the motion the app needs as it opens, so that the launch builds no motion.
export function releaseModule(geometry: LaceGeometry, drawingPath: string): string {
  return `// Made from ${drawingPath} and the motion by \`npm run lace\`.

// The release of the launch animation, in ms from its start.
export const LAUNCH_RELEASE_MS = ${Math.round(launchSequence(geometry).release * 1000)}
`
}
