import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { ExpoConfig } from 'expo/config'
import { readRepoText } from '../../../src/architecture/repoFiles'
import { DRAWING_PATH, madeFiles } from '../madeFiles'

const root = join(__dirname, '..', '..', '..')

// Loads the config and runs the mods it holds before Expo adds its plugins' own, ours: the files on the
// Android project given, the styles on those of Expo's splash plugin. Outside Jest, whose module loader
// the config's own would replace.
const READ_CONFIG = `
require('tsx/cjs')
const config = require('./app.config.ts').default
const modRequest = { projectRoot: process.cwd(), platformProjectRoot: process.argv[1] }
const { dangerous, styles } = config.mods.android
const icon = { $: { name: 'windowSplashScreenAnimatedIcon' }, _: '@drawable/splashscreen_logo' }
const splash = { $: { name: 'Theme.App.SplashScreen', parent: 'Theme.SplashScreen' }, item: [icon] }
Promise.all([
  dangerous({ ...config, modRequest }),
  styles({ ...config, modRequest, modResults: { resources: { style: [splash] } } }),
]).then(([, { modResults }]) => process.stdout.write('\\n' + JSON.stringify({ config, styles: modResults.resources.style })))
`

interface Style {
  $: { name: string; parent: string }
  item: { $: { name: string }; _: string }[]
}

describe("the app's configuration", () => {
  const made = madeFiles(readRepoText(DRAWING_PATH)).map(({ path }) => path)
  const androidProject = mkdtempSync(join(tmpdir(), 'lace-android-'))
  let text = ''
  let read: { config: ExpoConfig; styles: Style[] }

  beforeAll(() => {
    const run = spawnSync(process.execPath, ['-e', READ_CONFIG, androidProject], { cwd: root, encoding: 'utf8' })
    if (run.status !== 0) throw new Error(`the app's config could not be read: ${run.stderr}`)
    text = run.stdout.split('\n').at(-1) ?? ''
    read = JSON.parse(text)
  })

  afterAll(() => rmSync(androidProject, { recursive: true, force: true }))

  test('gives each made image its role', () => {
    const { icon, ios, web, android, plugins } = read.config
    expect([icon, ios?.icon]).toEqual(['./assets/images/icon.png', './assets/images/icon.png'])
    expect(web?.favicon).toBe('./assets/images/favicon.png')
    expect(android?.adaptiveIcon).toEqual({
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
      backgroundColor: '#F7EEDB',
    })
    expect(plugins).toContainEqual([
      'expo-splash-screen',
      {
        image: './assets/images/splash-icon.png',
        backgroundColor: '#F7EEDB',
        dark: { image: './assets/images/splash-icon-dark.png', backgroundColor: '#2E3A2F' },
        imageWidth: 288,
      },
    ])
  })

  test('puts the status bar icon in the Android project under the name expo-location looks for', () => {
    const drawable = readFileSync(join(androidProject, 'app/src/main/res/drawable/notification_icon.xml'), 'utf8')
    expect(drawable).toBe(readRepoText('assets/images/notification-icon.xml'))
  })

  const resource = (path: string) => readFileSync(join(androidProject, 'app/src/main/res', path), 'utf8')

  test('declares the animated lace as the splash of a launch nothing was chosen for, in each mode', () => {
    expect(resource('drawable-v31/splash_lace.xml')).toBe(readRepoText('assets/images/splash-lace.xml'))
    expect(resource('drawable-night-v31/splash_lace.xml')).toBe(readRepoText('assets/images/splash-lace-dark.xml'))
    expect(read.styles).toContainEqual({
      $: { name: 'Theme.App.SplashScreen', parent: 'Theme.SplashScreen' },
      item: [{ $: { name: 'windowSplashScreenAnimatedIcon' }, _: '@drawable/splash_lace' }],
    })
  })

  test('gives the still lace a splash theme of its own, the normal one but for its icon, which the module asks for', () => {
    const still = read.styles.find(({ item }) => item.some(({ _ }) => _ === '@drawable/splashscreen_logo'))
    expect(still).toEqual({
      $: { name: 'Theme.App.SplashScreen.Still', parent: 'Theme.App.SplashScreen' },
      item: [{ $: { name: 'windowSplashScreenAnimatedIcon' }, _: '@drawable/splashscreen_logo' }],
    })
    expect(readRepoText('modules/splash/android/src/main/java/expo/modules/splash/NextSplash.kt')).toContain(`"${still?.$.name}"`)
  })

  test("declares Expo's still image as the splash before Android 12", () => {
    expect(resource('values/splash_lace.xml')).toContain('<drawable name="splash_lace">@drawable/splashscreen_logo</drawable>')
  })

  test('names every made image, and the folder of images holds nothing else', () => {
    const named = [...text.matchAll(/"\.\/(assets\/[^"]+)"/g)].map(([, path]) => path)
    expect(new Set(named)).toEqual(new Set(made.filter((path) => path.endsWith('.png'))))
    const held = readdirSync(join(root, 'assets/images')).map((name) => `assets/images/${name}`)
    expect(held.sort()).toEqual(made.filter((path) => path.startsWith('assets/')).sort())
  })
})
