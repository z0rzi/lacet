package expo.modules.splash

// How long the splash, once the app is ready, still waits before it fades: until the release, which the
// phone's animator scale brings nearer or farther, or not at all when that is past or the icon is still.
internal fun fadeDelay(releaseMs: Long, sinceAnimationStartMs: Long?, animatorScale: Float): Long {
  if (sinceAnimationStartMs == null) return 0
  val release = (releaseMs * animatorScale).toLong()
  return (release - sinceAnimationStartMs).coerceIn(0, release)
}
