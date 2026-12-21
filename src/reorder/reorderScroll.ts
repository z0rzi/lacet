import { createContext, useContext } from 'react'
import type { BottomSheetScrollViewMethods } from '@gorhom/bottom-sheet'
import type { AnimatedRef } from 'react-native-reanimated'

// The scroll a reorder list stands in, which a row dragged near its edge moves. `coveredBottom` is how
// much of its bottom lies under something, so the edge is the one seen. Without one, nothing scrolls.
export const ReorderScrollContext = createContext<{
  scrollRef?: AnimatedRef<BottomSheetScrollViewMethods>
  coveredBottom: number
}>({ coveredBottom: 0 })

export function useReorderScroll() {
  return useContext(ReorderScrollContext)
}
