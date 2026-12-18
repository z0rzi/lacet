import type { EnumField } from '../../components/enumField'
import { someEnumField } from '../../fields/enumValue'
import type { AppColors } from '../../theme/colors'
import type { FeatureDeclaration } from '../feature'

export const EFFORTS = ['easy', 'moderate', 'hard', 'max'] as const

export type Effort = (typeof EFFORTS)[number]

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

const effortField: EnumField<Effort> = {
  name: 'Effort',
  values: EFFORTS,
  label: effortLabel,
  color: effortColor,
}

const field = someEnumField(effortField)

export const effort = {
  code: 'effort',
  name: 'Effort',
  icon: 'barbell-outline',
  description: 'How hard an outing felt, asked when you save it.',
  hasSwitch: true,
  startsOn: true,
  fields: [
    {
      code: 'effort',
      storage: 'column',
      column: 'effort',
      columnType: 'text',
      value: { kind: 'enum', codes: EFFORTS },
      label: 'Effort',
      input: { kind: 'enum', field },
      display: { kind: 'badge', field },
    },
  ],
  sections: [],
} as const satisfies FeatureDeclaration
