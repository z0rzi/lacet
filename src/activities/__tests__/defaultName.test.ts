import { saveFormName } from '../defaultName'

const startedAt = new Date(2026, 7, 22, 10, 30).getTime()

describe('the default name, while nothing was typed', () => {
  it('names the sport along the linked trail', () => {
    expect(saveFormName(null, 'hike', 'Lac Blanc', startedAt)).toBe('Hike along Lac Blanc')
    expect(saveFormName(null, 'trail-run', 'Lac Blanc', startedAt)).toBe('Trail run along Lac Blanc')
  })

  it('names the sport on the start date when there is no trail', () => {
    expect(saveFormName(null, 'ride', null, startedAt)).toBe('Ride on Aug 22, 2026')
  })

  it('names the sport on the start date when the trail name is empty', () => {
    expect(saveFormName(null, 'run', '', startedAt)).toBe('Run on Aug 22, 2026')
  })
})

describe('saveFormName', () => {
  it('follows a change of sport while nothing was typed', () => {
    expect(saveFormName(null, 'hike', 'Lac Blanc', startedAt)).toBe('Hike along Lac Blanc')
    expect(saveFormName(null, 'ride', 'Lac Blanc', startedAt)).toBe('Ride along Lac Blanc')
  })

  it('is what the user typed, whatever the sport', () => {
    expect(saveFormName('Sunset loop', 'hike', 'Lac Blanc', startedAt)).toBe('Sunset loop')
    expect(saveFormName('Sunset loop', 'ride', 'Lac Blanc', startedAt)).toBe('Sunset loop')
  })

  it('stays empty once the user emptied it, whatever the sport', () => {
    expect(saveFormName('', 'hike', null, startedAt)).toBe('')
    expect(saveFormName('', 'run', null, startedAt)).toBe('')
  })
})
