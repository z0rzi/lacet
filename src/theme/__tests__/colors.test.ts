import { getColors, lightColors, darkColors } from '../colors'

test('trail line is purple in both themes', () => {
  expect(lightColors.trailLine).toBe('#9C27B0')
  expect(darkColors.trailLine).toBe('#9C27B0')
})

test('getColors selects palette by scheme, defaulting to light', () => {
  expect(getColors('dark')).toBe(darkColors)
  expect(getColors('light')).toBe(lightColors)
  expect(getColors('unspecified')).toBe(lightColors)
})

test('control surface differs between light and dark', () => {
  expect(lightColors.controlSurface).toBe('#FFFFFF')
  expect(darkColors.controlSurface).toBe('#2D2D2D')
})

test('intensity colors are defined in both themes', () => {
  for (const c of [lightColors, darkColors]) {
    expect(c.intensityLow).toMatch(/^#/)
    expect(c.intensityMedium).toMatch(/^#/)
    expect(c.intensityHigh).toMatch(/^#/)
  }
})

test('onControlAccent matches surface in both themes', () => {
  expect(lightColors.onControlAccent).toBe(lightColors.surface)
  expect(darkColors.onControlAccent).toBe(darkColors.surface)
})

test('onRecording matches surface in both themes', () => {
  expect(lightColors.onRecording).toBe(lightColors.surface)
  expect(darkColors.onRecording).toBe(darkColors.surface)
})

test('danger color is defined in both themes', () => {
  for (const c of [lightColors, darkColors]) {
    expect(c.danger).toMatch(/^#/)
  }
})

test('the user puck is the same in both themes, matching the map provider\'s puck image', () => {
  expect(lightColors.userPuck).toBe('#2196F3')
  expect(darkColors.userPuck).toBe(lightColors.userPuck)
  expect(darkColors.userPuckRing).toBe(lightColors.userPuckRing)
})

test("a switch's on thumb is the scheme's accent, and its on track the accent at half opacity", () => {
  expect(lightColors.switchThumbOn).toBe(lightColors.controlAccent)
  expect(lightColors.switchTrackOn).toBe('rgba(33, 150, 243, 0.5)')
  expect(darkColors.switchThumbOn).toBe(darkColors.controlAccent)
  expect(darkColors.switchTrackOn).toBe('rgba(66, 165, 245, 0.5)')
})

test('the rating colour, of the lit stars and the rating badges, is defined in both themes', () => {
  for (const c of [lightColors, darkColors]) {
    expect(c.rating).toMatch(/^#/)
  }
})
