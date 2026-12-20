package expo.modules.splash

import org.junit.Assert.assertEquals
import org.junit.Test

class FadeDelayTest {
  @Test
  fun readyBeforeTheRelease_waitsForIt() {
    assertEquals(291L, fadeDelay(releaseMs = 691, sinceAnimationStartMs = 400, animatorScale = 1f))
  }

  @Test
  fun readyAfterTheRelease_startsAtOnce() {
    assertEquals(0L, fadeDelay(releaseMs = 691, sinceAnimationStartMs = 692, animatorScale = 1f))
  }

  @Test
  fun readyDuringTheStroll_startsAtOnce() {
    assertEquals(0L, fadeDelay(releaseMs = 691, sinceAnimationStartMs = 8_400, animatorScale = 1f))
  }

  @Test
  fun recordingLive_startsAtOnce() {
    assertEquals(0L, fadeDelay(releaseMs = 0, sinceAnimationStartMs = 100, animatorScale = 1f))
  }

  @Test
  fun animationsOff_startsAtOnce() {
    assertEquals(0L, fadeDelay(releaseMs = 691, sinceAnimationStartMs = 100, animatorScale = 0f))
  }

  @Test
  fun animationsSlowed_waitsForTheSlowedRelease() {
    assertEquals(982L, fadeDelay(releaseMs = 691, sinceAnimationStartMs = 400, animatorScale = 2f))
  }

  @Test
  fun stillIcon_startsAtOnce() {
    assertEquals(0L, fadeDelay(releaseMs = 691, sinceAnimationStartMs = null, animatorScale = 1f))
  }

  @Test
  fun clockSetBackDuringTheAnimation_waitsNoLongerThanTheRelease() {
    assertEquals(691L, fadeDelay(releaseMs = 691, sinceAnimationStartMs = -3_600_000, animatorScale = 1f))
  }
}
