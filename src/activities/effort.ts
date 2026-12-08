import type { EnumField } from '../components/enumField'
import { EFFORTS, type Effort } from '../fields/storedFields'
import type { AppColors } from '../theme/colors'

const LABELS: Record<Effort, string> = { easy: 'Easy', moderate: 'Moderate', hard: 'Hard', max: 'Max' }

export function effortLabel(effort: Effort): string {
  return LABELS[effort]
}

export function effortColor(effort: Effort, colors: AppColors): string {
  switch (effort) {
    case 'easy': return colors.intensityLow
    case 'moderate': return colors.intensityMedium
    case 'hard': return colors.intensityHigh
    case 'max': return colors.danger
  }
}

export const effortField: EnumField<Effort> = {
  name: 'Effort',
  values: EFFORTS,
  label: effortLabel,
  color: effortColor,
}
