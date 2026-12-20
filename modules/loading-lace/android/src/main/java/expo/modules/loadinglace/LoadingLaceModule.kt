package expo.modules.loadinglace

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class LoadingLaceModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("LoadingLace")

    View(LoadingLaceView::class) {
      Events("onNotDrawn")

      Prop("dark") { view: LoadingLaceView, dark: Boolean -> view.dark = dark }

      Prop("quietMs") { view: LoadingLaceView, ms: Int -> view.quietMs = ms.toLong() }
    }
  }
}
