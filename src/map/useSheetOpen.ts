import { useState } from 'react'
import { runOnJS, useAnimatedReaction, type SharedValue } from 'react-native-reanimated'
import { sheetIsOpen } from './sheetIndex'

// The map sheet's open state, read from its live index on the UI thread and handed to JS only when it
// flips. gorhom's onAnimate / onChange are not a source for it: they speak when the sheet snaps, and a
// drag shows its open content from the first pixel.
export function useSheetOpen(animatedIndex: SharedValue<number>): boolean {
  const [open, setOpen] = useState(false)
  useAnimatedReaction(
    () => sheetIsOpen(animatedIndex.value),
    (next, previous) => {
      if (next !== previous) runOnJS(setOpen)(next)
    },
  )
  return open
}
