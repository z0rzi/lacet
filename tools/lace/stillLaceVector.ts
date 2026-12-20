import type { LaceColors, LaceGeometry } from '../../src/lace/types'
import { ANDROID_NAMESPACE, frameVector, placed, stillParts, VECTOR_HEADER } from './vectorDrawable'

// The finished lace in the drawing's whole frame, as an Android vector drawable.
export function stillLaceVector(geometry: LaceGeometry, colors: LaceColors): string {
  const vector = frameVector(geometry, placed(geometry, stillParts(geometry, colors)), ANDROID_NAMESPACE)
  return [VECTOR_HEADER, ...vector, ''].join('\n')
}
