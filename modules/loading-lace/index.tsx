import { useState, type ComponentType } from 'react'
import type { StyleProp, ViewStyle } from 'react-native'
import { requireNativeModule, requireNativeViewManager } from 'expo-modules-core'

interface LoadingLaceProps {
  dark: boolean
  // How long nothing is drawn, in ms from the moment the view is on screen.
  quietMs: number
  onNotDrawn: (event: { nativeEvent: { errorClass: string } }) => void
  style: StyleProp<ViewStyle>
}

function nativeView(): ComponentType<LoadingLaceProps> {
  // A missing module throws here; its view would be drawn as an error instead.
  requireNativeModule('LoadingLace')
  return requireNativeViewManager<LoadingLaceProps>('LoadingLace')
}

// The loading lace, drawn by Android alone once mounted; its props are read as it mounts. The native part
// is looked up by the first page that loads, since every page's code is read at launch.
export function LoadingLace(props: LoadingLaceProps) {
  const [NativeView] = useState(nativeView)
  return <NativeView {...props} />
}
