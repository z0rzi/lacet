import { copyFile, mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { AndroidConfig, withAndroidStyles, withDangerousMod, type ConfigPlugin } from 'expo/config-plugins'

const RESOURCES = 'app/src/main/res'

// The drawable expo-location looks for by name (LocationTaskService.getDefaultNotificationIcon) and
// puts in the status bar while recording.
const NOTIFICATION_DRAWABLE = 'drawable/notification_icon.xml'

// The splash's icon: the animated lace from Android 12 (API 31) on, and before it the still image that
// Expo's splash plugin makes, since an animated one would stay on its first moment there.
const SPLASH_DRAWABLE = 'splash_lace'
const STILL_DRAWABLE = 'splashscreen_logo'
const SPLASH_BEFORE_12 = `<?xml version="1.0" encoding="utf-8"?>
<resources>
  <drawable name="${SPLASH_DRAWABLE}">@drawable/${STILL_DRAWABLE}</drawable>
</resources>
`

interface LaceFiles {
  notificationIcon: string
  splash: { light: string; dark: string }
}

const withLaceResources: ConfigPlugin<LaceFiles> = (config, { notificationIcon, splash }) =>
  withDangerousMod(config, [
    'android',
    async (mod) => {
      const { projectRoot, platformProjectRoot } = mod.modRequest
      const place = async (resource: string, write: (target: string) => Promise<void>) => {
        const target = join(platformProjectRoot, RESOURCES, resource)
        await mkdir(dirname(target), { recursive: true })
        await write(target)
      }
      const copy = (file: string) => (target: string) => copyFile(join(projectRoot, file), target)
      await place(NOTIFICATION_DRAWABLE, copy(notificationIcon))
      await place(`drawable-v31/${SPLASH_DRAWABLE}.xml`, copy(splash.light))
      await place(`drawable-night-v31/${SPLASH_DRAWABLE}.xml`, copy(splash.dark))
      await place(`values/${SPLASH_DRAWABLE}.xml`, (target) => writeFile(target, SPLASH_BEFORE_12))
      return mod
    },
  ])

// The manifest's splash theme is Expo's, made by its plugin, which runs first. The still one changes
// only its icon; modules/splash asks for it by its name, and Android stores that name with the app's
// choice, so it is never renamed.
const NORMAL_THEME = { name: 'Theme.App.SplashScreen' }
const STILL_THEME = { name: 'Theme.App.SplashScreen.Still', parent: NORMAL_THEME.name }

const withSplashThemes: ConfigPlugin = (config) =>
  withAndroidStyles(config, (mod) => {
    const icons = [
      { parent: NORMAL_THEME, drawable: SPLASH_DRAWABLE },
      { parent: STILL_THEME, drawable: STILL_DRAWABLE },
    ]
    for (const { parent, drawable } of icons) {
      const icon = { name: 'windowSplashScreenAnimatedIcon', value: `@drawable/${drawable}` }
      mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, { add: true, parent, ...icon })
    }
    return mod
  })

// Puts the made files Expo's own plugins have no setting for into the generated Android project.
export const withLace: ConfigPlugin<LaceFiles> = (config, files) => withSplashThemes(withLaceResources(config, files))
