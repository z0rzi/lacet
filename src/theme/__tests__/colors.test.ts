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

test('the accent, its text and its progress hold their greens in both themes', () => {
  expect(lightColors).toMatchObject({
    controlAccent: '#3B6B45', onControlAccent: '#FFFFFF', controlAccentProgress: '#2B5034',
  })
  expect(darkColors).toMatchObject({
    controlAccent: '#8FC295', onControlAccent: '#1E1E1E', controlAccentProgress: '#B5DDB9',
  })
})

// WCAG 2 relative luminance of a `#RRGGBB` colour, and the contrast ratio of two.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [darker, lighter] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (lighter + 0.05) / (darker + 0.05)
}

test('black on white has the highest contrast, 21', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21)
})

test.each([
  ['light', lightColors],
  ['dark', darkColors],
] as const)('the text on an accent button reads at 4.5 or more in %s, its progress included', (_scheme, c) => {
  expect(contrast(c.onControlAccent, c.controlAccent)).toBeGreaterThanOrEqual(4.5)
  expect(contrast(c.onControlAccent, c.controlAccentProgress)).toBeGreaterThanOrEqual(4.5)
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
  expect(lightColors.switchTrackOn).toBe('rgba(59, 107, 69, 0.5)')
  expect(darkColors.switchThumbOn).toBe(darkColors.controlAccent)
  expect(darkColors.switchTrackOn).toBe('rgba(143, 194, 149, 0.5)')
})

test('the rating colour, of the lit stars and the rating badges, is defined in both themes', () => {
  for (const c of [lightColors, darkColors]) {
    expect(c.rating).toMatch(/^#/)
  }
})
