import { createHash } from 'node:crypto'
import { laceLooks } from '../../src/lace/looks'
import { launchSequence, loadingSequence } from '../../src/lace/motion'
import type { LaceColors, LaceGeometry } from '../../src/lace/types'
import { getColors } from '../../src/theme/colors'
import { animatedLace } from './animatedLace'
import { drawPicture, type Picture } from './drawPicture'
import { geometryModule } from './geometryModule'
import { notificationIcon } from './notificationIcon'
import { encodePng, readPngNote } from './png'
import { readDrawing } from './readDrawing'
import { releaseModule } from './releaseModule'
import { stillLaceVector } from './stillLaceVector'

export const DRAWING_PATH = 'assets/lace/lace-icon.svg'

// The launcher icon and each layer of the adaptive one, and the splash's canvas of 288 dp at the
// densest screen's four pixels per dp.
const ICON_SIZE = 1024
const SPLASH_SIZE = 1152
const FAVICON_SIZE = 48
const WHITE = '#FFFFFF'

// Every image the app's configuration names, by its path.
export function laceImages(colors: LaceColors): Record<string, Picture> {
  const { light, dark } = laceLooks(colors)
  return {
    'assets/images/icon.png': { size: ICON_SIZE, background: light.background, inks: light },
    'assets/images/android-icon-foreground.png': { size: ICON_SIZE, background: null, inks: light },
    'assets/images/android-icon-background.png': { size: ICON_SIZE, background: light.background, inks: null },
    'assets/images/android-icon-monochrome.png': { size: ICON_SIZE, background: null, inks: { lace: WHITE, tips: WHITE } },
    'assets/images/splash-icon.png': { size: SPLASH_SIZE, background: null, inks: light },
    'assets/images/splash-icon-dark.png': { size: SPLASH_SIZE, background: null, inks: dark },
    'assets/images/favicon.png': { size: FAVICON_SIZE, background: light.background, inks: light },
  }
}

interface MadeFile {
  path: string
  content: () => Buffer
  // Why a file at this path is not the one the command makes, or null when it is.
  staleness: (file: Buffer) => string | null
}

const FINGERPRINT = 'lace-drawing'

// What an image was drawn from: the part of the drawing it shows, and how it shows it.
function fingerprint({ colors: _, ...shape }: LaceGeometry, picture: Picture): string {
  const { size, background, inks } = picture
  const shown = inks === null ? { size, background } : { size, background, lace: inks.lace, tips: inks.tips, shape }
  return createHash('sha256').update(JSON.stringify(shown)).digest('hex')
}

function madeText(path: string, text: string): MadeFile {
  const content = Buffer.from(text)
  return { path, content: () => content, staleness: (file) => (file.equals(content) ? null : 'its text is not what the command gives') }
}

function madeImage(path: string, geometry: LaceGeometry, picture: Picture): MadeFile {
  const text = fingerprint(geometry, picture)
  return {
    path,
    content: () => encodePng(picture.size, drawPicture(geometry, picture), { keyword: FINGERPRINT, text }),
    staleness: (file) => (readPngNote(file, FINGERPRINT) === text ? null : 'it was made from another drawing'),
  }
}

// The resources of the module that draws the loading lace, which names them.
const LOADING_LACE = 'modules/loading-lace/android/src/main/res/drawable/loading_lace'

// The loading lace sits on the app's own background, which the walking dot's halo takes.
function loadingLaces(geometry: LaceGeometry): MadeFile[] {
  const looks = laceLooks(geometry.colors)
  return (['light', 'dark'] as const).flatMap((mode) => {
    const colors = { ...looks[mode], background: getColors(mode).background }
    const suffix = mode === 'dark' ? '_dark' : ''
    return [
      madeText(`${LOADING_LACE}${suffix}.xml`, animatedLace(geometry, colors, loadingSequence(geometry))),
      madeText(`${LOADING_LACE}_still${suffix}.xml`, stillLaceVector(geometry, colors)),
    ]
  })
}

export function madeFiles(drawing: string): MadeFile[] {
  const geometry = readDrawing(drawing)
  const { light, dark } = laceLooks(geometry.colors)
  return [
    madeText('src/lace/geometry.ts', geometryModule(geometry, DRAWING_PATH)),
    madeText('src/lace/release.ts', releaseModule(geometry, DRAWING_PATH)),
    madeText('assets/images/notification-icon.xml', notificationIcon(geometry)),
    madeText('assets/images/splash-lace.xml', animatedLace(geometry, light, launchSequence(geometry))),
    madeText('assets/images/splash-lace-dark.xml', animatedLace(geometry, dark, launchSequence(geometry))),
    ...loadingLaces(geometry),
    ...Object.entries(laceImages(geometry.colors)).map(([path, picture]) => madeImage(path, geometry, picture)),
  ]
}

export function findStaleFiles(files: MadeFile[], read: (path: string) => Buffer | null): { path: string; why: string }[] {
  return files.flatMap(({ path, staleness }) => {
    const file = read(path)
    const why = file === null ? 'it is missing' : staleness(file)
    return why === null ? [] : [{ path, why }]
  })
}
