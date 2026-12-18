import type { MaterialCommunityIcons } from '@expo/vector-icons'
import { someEnumField } from '../../fields/enumValue'
import type { AppColors } from '../../theme/colors'
import type { FeatureDeclaration } from '../feature'

const WEATHERS = ['sunny', 'cloudy', 'rain', 'snow', 'wind'] as const

type Weather = (typeof WEATHERS)[number]

const LABELS: Record<Weather, string> = { sunny: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', snow: 'Snow', wind: 'Wind' }

const ICONS: Record<Weather, keyof typeof MaterialCommunityIcons.glyphMap> = {
  sunny: 'weather-sunny',
  cloudy: 'weather-cloudy',
  rain: 'weather-rainy',
  snow: 'weather-snowy',
  wind: 'weather-windy',
}

function weatherColor(weather: Weather, colors: AppColors): string {
  switch (weather) {
    case 'sunny': return colors.warning
    case 'cloudy': return colors.onSurfaceVariant
    case 'rain': return colors.controlAccent
    case 'snow': return colors.onSurface
    case 'wind': return colors.controlAccentProgress
  }
}

const field = someEnumField<Weather>({
  name: 'Weather',
  values: WEATHERS,
  label: (weather) => LABELS[weather],
  color: weatherColor,
  icon: (weather) => ICONS[weather],
})

export const weather = {
  code: 'weather',
  name: 'Weather',
  icon: 'partly-sunny-outline',
  description: 'The weather on an outing, asked when you save it.',
  hasSwitch: true,
  startsOn: false,
  fields: [
    {
      code: 'weather',
      storage: 'column',
      column: 'weather',
      columnType: 'text',
      value: { kind: 'enum', codes: WEATHERS },
      label: 'Weather',
      input: { kind: 'enum', field },
      display: { kind: 'badge', field },
    },
  ],
  sections: [],
} as const satisfies FeatureDeclaration
