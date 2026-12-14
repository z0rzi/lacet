import { difficultyField } from '../../trails/difficulty'
import { darkColors, lightColors } from '../../theme/colors'
import { enumBadge } from '../badge'

describe("an enum value's badge", () => {
  const badge = enumBadge(difficultyField, 'hard')

  test("shows its field's label for the value and speaks it the same", () => {
    expect(badge).toMatchObject({ text: 'Hard', spoken: 'Hard' })
  })

  test("takes its field's colour for the value, in each theme", () => {
    expect(badge.color(lightColors)).toBe(lightColors.intensityHigh)
    expect(badge.color(darkColors)).toBe(darkColors.intensityHigh)
  })

  test('is keyed by its field, so badges of different fields share a row', () => {
    expect(enumBadge(difficultyField, 'easy').key).toBe(badge.key)
    expect(badge.key).not.toBe(enumBadge({ ...difficultyField, name: 'Other' }, 'hard').key)
  })
})
