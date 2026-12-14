import { createContext, useContext } from 'react'

// Whether the card's details are on the phone's screen: the card is open, on the visible Map. They
// stay mounted and laid out while it is collapsed.
export const DetailsShownContext = createContext(false)

// For details whose content costs a read or a computation, done only while they are shown.
export function useDetailsShown(): boolean {
  return useContext(DetailsShownContext)
}
