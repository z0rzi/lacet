package expo.modules.splash

import android.app.Activity
import android.content.res.Resources
import android.os.Build
import androidx.annotation.RequiresApi

// The theme of the still splash, which tools/lace/withLace.ts declares. Android stores a choice by the
// theme's name.
private const val STILL_THEME = "Theme.App.SplashScreen.Still"

// Android keeps the choice for the launches to come, whatever becomes of the process. Without one it
// shows the splash the manifest declares, so the normal splash is the lack of a choice.
@RequiresApi(Build.VERSION_CODES.S)
internal fun setNextSplashStill(activity: Activity, still: Boolean) {
  activity.splashScreen.setSplashScreenTheme(if (still) stillTheme(activity) else Resources.ID_NULL)
}

private fun stillTheme(activity: Activity): Int {
  val theme = activity.resources.getIdentifier(STILL_THEME, "style", activity.packageName)
  check(theme != Resources.ID_NULL) { "the theme $STILL_THEME is missing" }
  return theme
}
