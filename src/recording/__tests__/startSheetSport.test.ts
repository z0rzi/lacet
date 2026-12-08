import { startSheetSport } from '../startSheetSport'

const trails = [
  { id: 3, sport: 'run' as const },
  { id: 5, sport: 'ride' as const },
]

describe('startSheetSport', () => {
  it("opens on the selected trail's intended sport", () => {
    expect(startSheetSport({ kind: 'trail', id: 5 }, trails, 'walk')).toBe('ride')
  })

  it('opens on the last sport used when no trail is selected', () => {
    expect(startSheetSport(null, trails, 'trail-run')).toBe('trail-run')
  })

  it('opens on the last sport used when an activity is shown', () => {
    expect(startSheetSport({ kind: 'activity', id: 3 }, trails, 'walk')).toBe('walk')
  })

  it('opens on the last sport used when the selected trail is not in the list', () => {
    expect(startSheetSport({ kind: 'trail', id: 9 }, trails, 'hike')).toBe('hike')
  })
})
