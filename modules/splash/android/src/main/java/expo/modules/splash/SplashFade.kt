package expo.modules.splash

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.app.Activity
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.view.animation.AccelerateInterpolator
import android.window.SplashScreenView
import androidx.annotation.RequiresApi
import java.time.Duration
import java.time.Instant

// The splash's fade into the app, in place of Expo's, which does not wait and leaves the icon opaque.
// Its state belongs to the main thread.
@RequiresApi(Build.VERSION_CODES.S)
internal object SplashFade {
  private const val FADE_MS = 400L

  private val main = Handler(Looper.getMainLooper())
  private var releaseMs = 0L
  // The splash that is ready to leave and waits for the release.
  private var waiting: SplashScreenView? = null
  private val leave = Runnable {
    waiting?.let(::fade)
    waiting = null
  }

  // An activity has one exit listener: the last one set. Expo's is set before React starts, and again by
  // its `setOptions`, which nothing calls.
  fun takeOver(activity: Activity) {
    activity.splashScreen.setOnExitAnimationListener { view ->
      waiting = view
      schedule(view)
    }
  }

  // Also heard by a splash already waiting, for two cases. JavaScript lets the splash go before it has
  // read whether a recording is live. And an activity opened onto a live JavaScript runtime is not held,
  // so its splash starts to leave before JavaScript speaks, on what it last said: at the launch before,
  // or as a recording started or ended since.
  fun setFadeRelease(ms: Long) {
    main.post {
      releaseMs = ms
      waiting?.let(::schedule)
    }
  }

  private fun schedule(view: SplashScreenView) {
    val sinceStart = view.iconAnimationStart?.let { Duration.between(it, Instant.now()).toMillis() }
    val delay = fadeDelay(releaseMs, sinceStart, animatorScale(view.context))
    main.removeCallbacks(leave)
    // Even with no delay, a posted fade would wait behind the map's mounting on the main thread.
    if (delay == 0L) leave.run() else main.postDelayed(leave, delay)
  }

  // The icon is drawn on a surface of its own, which does not follow the opacity of the view around it.
  private fun fade(view: SplashScreenView) {
    val icon = view.iconView
    ValueAnimator.ofFloat(1f, 0f).apply {
      duration = FADE_MS
      interpolator = AccelerateInterpolator()
      addUpdateListener {
        val opacity = it.animatedValue as Float
        view.transitionAlpha = opacity
        icon?.alpha = opacity
      }
      addListener(object : AnimatorListenerAdapter() {
        override fun onAnimationEnd(animation: Animator) = view.remove()
      })
      start()
    }
  }

  // The battery saver may turn animations off without touching the setting.
  private fun animatorScale(context: Context): Float =
    if (ValueAnimator.areAnimatorsEnabled()) {
      Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f)
    } else {
      0f
    }
}
