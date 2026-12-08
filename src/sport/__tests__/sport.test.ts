import { MaterialCommunityIcons } from '@expo/vector-icons'
import { darkColors, lightColors } from '../../theme/colors'
import { DEFAULT_SPORT, SPORT_CODES, readSport, sportField, sportInfo } from '../sport'

test('the list holds the five sports in order', () => {
  expect(SPORT_CODES).toEqual(['walk', 'hike', 'run', 'trail-run', 'ride'])
})

test('each sport has its name and its title form', () => {
  expect(SPORT_CODES.map((s) => [sportInfo(s).name, sportInfo(s).titleForm])).toEqual([
    ['Walk', 'Walking'],
    ['Hike', 'Hiking'],
    ['Run', 'Running'],
    ['Trail run', 'Trail running'],
    ['Ride', 'Riding'],
  ])
})

test('each sport has an icon of the Material Community set', () => {
  expect(SPORT_CODES.map((s) => sportInfo(s).icon)).toEqual(['walk', 'hiking', 'run', 'run-fast', 'bike'])
  for (const sport of SPORT_CODES) expect(MaterialCommunityIcons.glyphMap).toHaveProperty(sportInfo(sport).icon)
})

test('pace is the default on foot, speed on a ride', () => {
  expect(SPORT_CODES.map((s) => sportInfo(s).defaultPaceSpeed)).toEqual(['pace', 'pace', 'pace', 'pace', 'speed'])
})

test('a stored code reads as its sport', () => {
  for (const sport of SPORT_CODES) expect(readSport(sport)).toBe(sport)
})

test('a stored value that is not a code reads as hike, the empty one included', () => {
  expect(DEFAULT_SPORT).toBe('hike')
  for (const stored of ['', 'swim', 'Hike', ' hike', 'trail run', 'hasOwnProperty', '__proto__']) {
    expect(readSport(stored)).toBe('hike')
  }
})

test('the sport is an enum field whose colour is the accent for every sport', () => {
  expect(sportField.name).toBe('Sport')
  expect(sportField.values).toEqual(SPORT_CODES)
  expect(sportField.label('trail-run')).toBe('Trail run')
  expect(sportField.icon?.('ride')).toBe('bike')
  for (const colors of [lightColors, darkColors]) {
    for (const sport of SPORT_CODES) expect(sportField.color(sport, colors)).toBe(colors.controlAccent)
  }
})
