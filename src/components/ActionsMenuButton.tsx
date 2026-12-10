import { useImperativeHandle, useRef, type Ref } from 'react'
import type { View } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { IconButton } from './IconButton'
import type { MenuAnchor } from './ActionsMenu'

// Opens the menu as a press on the ⋮ does, for a row whose own tap opens it too.
export interface ActionsMenuOpener {
  open: () => void
}

// The ⋮ that opens an entity's ActionsMenu, reporting its own window frame.
export function ActionsMenuButton({
  ref,
  accessibilityLabel,
  onOpen,
}: {
  ref?: Ref<ActionsMenuOpener>
  accessibilityLabel: string
  onOpen: (anchor: MenuAnchor) => void
}) {
  const c = useTheme()
  const button = useRef<View>(null)
  const open = () => {
    button.current?.measureInWindow((x, y, width, height) => onOpen({ right: x + width, top: y, bottom: y + height }))
  }
  useImperativeHandle(ref, () => ({ open }))
  return (
    <IconButton
      ref={button}
      icon="ellipsis-vertical"
      color={c.onSurfaceVariant}
      accessibilityLabel={accessibilityLabel}
      onPress={open}
    />
  )
}
