package expo.modules.loadinglace

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Context
import android.graphics.drawable.Animatable
import android.widget.ImageView
import expo.modules.kotlin.viewevent.EventDispatcher

// The loading lace: nothing for a while, then the lace being tied and strolling, or the still lace with
// the phone's animations off. Android runs all of it, from the moment the view is on screen until it
// leaves, so it goes on while JavaScript is busy loading the page.
@SuppressLint("AppCompatCustomView", "ViewConstructor")
class LoadingLaceView(context: Context) : ImageView(context) {
  var dark = false
  var quietMs = 0L

  private val onNotDrawn by EventDispatcher()
  private val show = Runnable {
    try {
      // Android keeps a resource's drawable and shares its state: without a state of its own, a lace would
      // start from where the one before it stopped.
      val lace = context.getDrawable(laceResource())?.mutate()
      setImageDrawable(lace)
      (lace as? Animatable)?.start()
    } catch (error: Exception) {
      setImageDrawable(null)
      onNotDrawn(mapOf("errorClass" to error.javaClass.simpleName))
    }
  }

  init {
    scaleType = ScaleType.FIT_XY
  }

  // Made by `npm run lace` (tools/lace/madeFiles.ts).
  private fun laceResource(): Int =
    if (ValueAnimator.areAnimatorsEnabled()) {
      if (dark) R.drawable.loading_lace_dark else R.drawable.loading_lace
    } else {
      if (dark) R.drawable.loading_lace_still_dark else R.drawable.loading_lace_still
    }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    postDelayed(show, quietMs)
  }

  override fun onDetachedFromWindow() {
    removeCallbacks(show)
    (drawable as? Animatable)?.stop()
    setImageDrawable(null)
    super.onDetachedFromWindow()
  }
}
