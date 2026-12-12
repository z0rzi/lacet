import { EFFORTS, effort, effortLabel, effortColor } from '../effort'
import { lightColors } from '../../../theme/colors'

test('effortLabel capitalizes each level', () => {
  expect(effortLabel('easy')).toBe('Easy')
  expect(effortLabel('moderate')).toBe('Moderate')
  expect(effortLabel('hard')).toBe('Hard')
  expect(effortLabel('max')).toBe('Max')
})

test('effortColor maps each level to its theme color', () => {
  expect(effortColor('easy', lightColors)).toBe(lightColors.intensityLow)
  expect(effortColor('moderate', lightColors)).toBe(lightColors.intensityMedium)
  expect(effortColor('hard', lightColors)).toBe(lightColors.intensityHigh)
  expect(effortColor('max', lightColors)).toBe(lightColors.danger)
})

test("effort's field asks and shows the effort enum through the generic controls", () => {
  const [field] = effort.fields
  const seen = [field.input.field, field.display.field].map((enumField) =>
    enumField.open((typed) => ({
      name: typed.name,
      values: typed.values,
      labels: typed.values.map((value) => typed.label(value)),
      colors: typed.values.map((value) => typed.color(value, lightColors)),
    })),
  )
  const expected = {
    name: 'Effort',
    values: EFFORTS,
    labels: ['Easy', 'Moderate', 'Hard', 'Max'],
    colors: [lightColors.intensityLow, lightColors.intensityMedium, lightColors.intensityHigh, lightColors.danger],
  }
  expect(seen).toEqual([expected, expected])
})
