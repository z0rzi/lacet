import { createContext, useContext } from 'react'

// How far the touch target of a control above it, the card's pip row, reaches down over the top of the
// head: none over the sections under the title.
export const CoveredTopContext = createContext(0)

// For a section that answers a touch as it lands, which there is the control's.
export function useCoveredTop(): number {
  return useContext(CoveredTopContext)
}
