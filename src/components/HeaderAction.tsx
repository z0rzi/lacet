import type { ComponentProps } from 'react'
import { Stack } from 'expo-router'
import { useTheme } from '../theme/useTheme'
import { IconButton } from './IconButton'

type HeaderIconProps = Omit<ComponentProps<typeof IconButton>, 'color' | 'size' | 'ref'>

// An icon on the header's line, in the header's size and colour: the one owner of a header icon's look.
export function HeaderIcon(props: HeaderIconProps) {
  const c = useTheme()
  return <IconButton {...props} size={24} color={c.onSurface} />
}

// A screen's action on its header's line, right of the title. Declared from inside the screen,
// where the action's state lives, as the screen's `headerRight` option, which AppHeader draws.
export function HeaderAction(props: HeaderIconProps) {
  return <Stack.Screen options={{ headerRight: () => <HeaderIcon {...props} /> }} />
}
