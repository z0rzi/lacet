import { useCallback, useState } from 'react'
import type { MenuAnchor } from './ActionsMenu'

// What a list row's ⋮ menu acts on, and where the menu opens. Closing the menu clears the anchor
// and keeps the item, for what a menu item opened (a sheet, a chooser); `drop` forgets both. Given
// the list's items, an item that has left the list is no target.
export function useActionsMenuTarget<T extends { id: number }>(listed?: readonly { id: number }[]) {
  const [target, setTarget] = useState<{ item: T; anchor: MenuAnchor | null } | null>(null)
  const open = useCallback((item: T, anchor: MenuAnchor) => setTarget({ item, anchor }), [])
  const closeMenu = useCallback(() => setTarget((t) => t && { ...t, anchor: null }), [])
  const drop = useCallback(() => setTarget(null), [])
  const stillListed = target !== null && (listed === undefined || listed.some((item) => item.id === target.item.id))
  return { target: stillListed ? target : null, open, closeMenu, drop }
}
