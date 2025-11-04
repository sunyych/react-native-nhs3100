package com.nhs3100

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = Nhs3100Module.NAME)
class Nhs3100Module(reactContext: ReactApplicationContext) :
  NativeNhs3100Spec(reactContext) {

  override fun getName(): String {
    return NAME
  }

  // Example method
  // See https://reactnative.dev/docs/native-modules-android
  override fun multiply(a: Double, b: Double): Double {
    return a * b
  }

  companion object {
    const val NAME = "Nhs3100"
  }
}
