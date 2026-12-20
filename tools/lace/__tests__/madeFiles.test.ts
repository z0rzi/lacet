import * as fs from 'node:fs'
import { readRepoText } from '../../../src/architecture/repoFiles'
import { LACE } from '../../../src/lace/geometry'
import { launchSequence } from '../../../src/lace/motion'
import { LAUNCH_RELEASE_MS } from '../../../src/lace/release'
import { DRAWING_PATH, findStaleFiles, madeFiles } from '../madeFiles'

const COMMAND = 'npm run lace'
const readRepoFile = (path: string): Buffer | null => (fs.existsSync(path) ? fs.readFileSync(path) : null)

describe('the files made from the drawing', () => {
  const drawing = readRepoText(DRAWING_PATH)

  test('every committed file is the one the command makes from the drawing in the repo', () => {
    const report = findStaleFiles(madeFiles(drawing), readRepoFile)
      .map(({ path, why }) => `  ${path}: ${why}`)
      .join('\n')
    expect(report === '' ? '' : `\nFiles that do not match ${DRAWING_PATH} (run \`${COMMAND}\`):\n${report}\n`).toBe('')
  })

  test('a change to the drawing makes every file that shows it stale', () => {
    const wider = drawing.replace('stroke-width="52"', 'stroke-width="50"')
    const files = madeFiles(wider)
    const stale = findStaleFiles(files, readRepoFile).map(({ path }) => path)
    expect(stale).toEqual([
      'src/lace/geometry.ts',
      'assets/images/notification-icon.xml',
      'assets/images/splash-lace.xml',
      'assets/images/splash-lace-dark.xml',
      'modules/loading-lace/android/src/main/res/drawable/loading_lace.xml',
      'modules/loading-lace/android/src/main/res/drawable/loading_lace_still.xml',
      'modules/loading-lace/android/src/main/res/drawable/loading_lace_dark.xml',
      'modules/loading-lace/android/src/main/res/drawable/loading_lace_still_dark.xml',
      'assets/images/icon.png',
      'assets/images/android-icon-foreground.png',
      'assets/images/android-icon-monochrome.png',
      'assets/images/splash-icon.png',
      'assets/images/splash-icon-dark.png',
      'assets/images/favicon.png',
    ])
    const showNoLace = files.map(({ path }) => path).filter((path) => !stale.includes(path))
    expect(showNoLace).toEqual(['src/lace/release.ts', 'assets/images/android-icon-background.png'])
  })

  test('the release the fade waits for is the one of the launch animation', () => {
    expect(LAUNCH_RELEASE_MS / 1000).toBeCloseTo(launchSequence(LACE).release, 3)
  })

  test('a missing file, an edited text and an image the command did not make are each reported', () => {
    const readings: Record<string, Buffer | null> = {
      'src/lace/geometry.ts': Buffer.from('export const LACE = {}'),
      'assets/images/icon.png': fs.readFileSync('src/map/providers/mapbox/puck-transparent.png'),
      'assets/images/favicon.png': null,
    }
    const read = (path: string) => (path in readings ? readings[path] : readRepoFile(path))
    expect(findStaleFiles(madeFiles(drawing), read)).toEqual([
      { path: 'src/lace/geometry.ts', why: 'its text is not what the command gives' },
      { path: 'assets/images/icon.png', why: 'it was made from another drawing' },
      { path: 'assets/images/favicon.png', why: 'it is missing' },
    ])
  })
})
