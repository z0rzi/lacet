import { darkColors, lightColors, type AppColors } from '../../../theme/colors'
import { weather } from '../weather'

type EnumField = (typeof weather.fields)[0]['input']['field']

function colorByWeather(field: EnumField, colors: AppColors): Record<string, string> {
  return field.open((typed) => Object.fromEntries(typed.values.map((value) => [value, typed.color(value, colors)])))
}

function weatherColors(colors: AppColors) {
  const [field] = weather.fields
  return { asked: colorByWeather(field.input.field, colors), shown: colorByWeather(field.display.field, colors) }
}

test.each([
  ['light', lightColors, { rain: '#2196F3', wind: '#1565C0' }],
  ['dark', darkColors, { rain: '#42A5F5', wind: '#90CAF9' }],
] as const)('rain and wind are blue in %s, asked and shown', (_scheme, colors, blues) => {
  expect(weatherColors(colors)).toMatchObject({ asked: blues, shown: blues })
})

test('rain and wind keep their colours when the accent changes', () => {
  const recoloured = { ...lightColors, controlAccent: '#010101', controlAccentProgress: '#020202' }
  expect(weatherColors(recoloured)).toEqual(weatherColors(lightColors))
})
