import { createContext, useContext } from 'react'
import type { ViewProps } from 'react-native'

// How much of a part of the card, its head or its details, is on the phone's screen: none of it, its
// top alone, which the collapsed card shows of its head, or all it holds, the card being open. A part
// stays mounted and laid out whole whatever is shown of it.
type PartShown = 'none' | 'top' | 'whole'

export const PartShownContext = createContext<PartShown>('none')

// For a section whose content costs a read or a computation, done only while it is shown.
export function usePartShown(): PartShown {
  return useContext(PartShownContext)
}

// For a section that can be the head, which the collapsed card crops to its first line or row: what
// each takes, by its index, so a screen reader reaches the others only once the card is open.
export function useCroppedAccessibility(): (index: number) => ViewProps['importantForAccessibility'] {
  const whole = usePartShown() === 'whole'
  return (index) => (index > 0 && !whole ? 'no-hide-descendants' : 'auto')
}
