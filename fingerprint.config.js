// The native fingerprint (@expo/fingerprint), as the toolkit's build command computes it. `extra`
// carries the build's own identity (app.config.ts), so it stays out of the hash; the rest are
// the library's defaults. The library hashes the images it finds in the config; the ones it does
// not look for are named here.
/** @type {import('expo/fingerprint').Config} */
const config = {
  sourceSkips: ['PackageJsonAndroidAndIosScriptsIfNotContainRun', 'ExpoConfigExtraSection'],
  extraSources: ['android-icon-monochrome.png', 'notification-icon.xml', 'splash-lace.xml', 'splash-lace-dark.xml'].map((name) => ({
    type: 'file',
    filePath: `assets/images/${name}`,
    reasons: ['laceFiles'],
  })),
}
module.exports = config
