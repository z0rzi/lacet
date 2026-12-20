package expo.modules.splash

import android.os.Build
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SplashModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Splash")

    Function("setFadeRelease") { ms: Double ->
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) SplashFade.setFadeRelease(ms.toLong())
    }

    AsyncFunction("setNextSplashStill") { still: Boolean ->
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) setNextSplashStill(appContext.throwingActivity, still)
    }.runOnQueue(Queues.MAIN)
  }
}
