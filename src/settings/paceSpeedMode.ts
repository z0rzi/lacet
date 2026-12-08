const PACE_SPEED_MODES = ['pace', 'speed'] as const

export type PaceSpeedMode = (typeof PACE_SPEED_MODES)[number]

export function isPaceSpeedMode(value: unknown): value is PaceSpeedMode {
  return PACE_SPEED_MODES.some((mode) => mode === value)
}

export function nextPaceSpeedMode(mode: PaceSpeedMode): PaceSpeedMode {
  return mode === 'pace' ? 'speed' : 'pace'
}
