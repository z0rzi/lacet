import { State } from 'react-native-gesture-handler'
import { runOnJS, useAnimatedReaction, useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { ANIMATION_STATUS, useBottomSheet, useBottomSheetInternal } from '@gorhom/bottom-sheet'
import { standingIndex } from './sheetIndex'
import { appliedSnapPoints } from './sheetSnapPoints'

// What moves the map card within a state, rendered as the sheet's child and drawing nothing: the
// measured snap points handed to gorhom once no finger holds the card, and the word that the card has
// settled. On the UI thread, where the drag is, so no measurement slips in under a finger.
export function SheetMotion({
  rest,
  open,
  snapPoints,
  onSettled,
}: {
  // The snap points as measured.
  rest: number
  open: number
  // The snap points in force, the ones gorhom reads, in its type.
  snapPoints: SharedValue<(string | number)[]>
  // Told of every move once the card stands on a snap point, one to the same snap point at another
  // height included, which gorhom's onChange leaves out.
  onSettled: (index: number) => void
}) {
  const { animatedPosition } = useBottomSheet()
  // The detents, the animation and the drag have no public read: @gorhom/bottom-sheet 5.2.14's
  // internal context.
  const { animatedDetentsState, animatedAnimationState, animatedContentGestureState } = useBottomSheetInternal()
  const dragged = useDerivedValue(() => {
    const gesture = animatedContentGestureState.get()
    return gesture === State.BEGAN || gesture === State.ACTIVE
  })
  useAnimatedReaction(
    () => dragged.get(),
    (held) => snapPoints.set(appliedSnapPoints(snapPoints.get(), [rest, open], held)),
  )

  // Where the card last settled, forgotten once it leaves: a hold that moves nothing is no move.
  const settledAt = useSharedValue<number | null>(null)
  useAnimatedReaction(
    () => {
      const position = animatedPosition.get()
      const index = standingIndex({
        position,
        detents: animatedDetentsState.get().detents,
        moving: dragged.get() || animatedAnimationState.get().status === ANIMATION_STATUS.RUNNING,
      })
      return { index, position }
    },
    ({ index, position }) => {
      if (position === settledAt.get()) return
      settledAt.set(index === null ? null : position)
      if (index !== null) runOnJS(onSettled)(index)
    },
  )
  return null
}
