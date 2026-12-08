import type { Sport } from '../sport/sport'
import type { Selection } from '../store/mapStore'

// The sport the start sheet opens on: the selected trail's intended sport, else the last sport used.
export function startSheetSport(
  selection: Selection | null,
  trails: readonly { id: number; sport: Sport }[],
  lastSport: Sport,
): Sport {
  const trail = selection?.kind === 'trail' ? trails.find((t) => t.id === selection.id) : undefined
  return trail?.sport ?? lastSport
}
