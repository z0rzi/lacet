import { splashFor } from '../nextSplash'

test.each([
  ['no recording', 'idle', 'normal'],
  ['a live recording', 'recording', 'still'],
  ['a paused recording', 'paused', 'still'],
] as const)('with %s the next launch shows the %s splash', (_, phase, splash) => {
  expect(splashFor(phase)).toBe(splash)
})
