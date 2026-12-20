import type { LaceColors } from './types'

// In dark mode the tips and the background trade colours, so the tips stay visible.
export function laceLooks(colors: LaceColors): Record<'light' | 'dark', LaceColors> {
  return { light: colors, dark: { ...colors, tips: colors.background, background: colors.tips } }
}
