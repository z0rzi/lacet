import { recordingTitle } from '../recordingTitle'

describe('recordingTitle', () => {
  it.each([
    ['walk', 'Walking'],
    ['hike', 'Hiking'],
    ['run', 'Running'],
    ['trail-run', 'Trail running'],
    ['ride', 'Riding'],
  ] as const)('reads the title form of %s, then the trail followed when there is one', (sport, titleForm) => {
    expect(recordingTitle(sport, 'Lac Blanc')).toEqual({ word: titleForm, rest: 'along Lac Blanc' })
    expect(recordingTitle(sport, null)).toEqual({ word: titleForm, rest: null })
  })
})
