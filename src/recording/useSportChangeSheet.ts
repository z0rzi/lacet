import { useCallback, useRef } from 'react'
import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import type { Sport } from '../sport/sport'
import { actionThrew } from './actionThrew'
import { changeSportFromSheet } from './mapRecording'

// The title line's pencil and the sport sheet it opens in edit form, on the recording's sport. A
// choice closes the sheet and changes the sport at once; a failed write leaves the old one shown.
export function useSportChangeSheet(sport: Sport) {
  const ref = useRef<BottomSheetModal>(null)

  const onOpen = useCallback(() => ref.current?.present(), [])

  const onSelect = useCallback(async (next: Sport) => {
    ref.current?.dismiss()
    try {
      await changeSportFromSheet(next)
    } catch (error) {
      actionThrew('change sport threw', 'Could not change the sport', error)
    }
  }, [])

  return { onOpen, sheet: { ref, sport, onSelect, form: 'edit' as const } }
}
