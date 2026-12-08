jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))

import AsyncStorage from '@react-native-async-storage/async-storage'
import { logEvent } from '../../log'
import { featureIsOn } from '../../features/features'
import { SPORT_CODES, type Sport } from '../../sport/sport'
import { paceSpeedModeOf, usePreferencesStore, ELEVATION_SMOOTHING_PRESETS } from '../preferencesStore'

beforeEach(() => usePreferencesStore.setState({ elevationSmoothingMeters: 50, lastSport: 'hike' }))

describe('elevation smoothing preference', () => {
  it('defaults to 50 m', () => {
    expect(usePreferencesStore.getState().elevationSmoothingMeters).toBe(50)
  })
  it('setElevationSmoothing updates the value', () => {
    usePreferencesStore.getState().setElevationSmoothing(100)
    expect(usePreferencesStore.getState().elevationSmoothingMeters).toBe(100)
  })
  it('exposes presets including Off (0) and the 50 m default', () => {
    expect(ELEVATION_SMOOTHING_PRESETS).toContain(0)
    expect(ELEVATION_SMOOTHING_PRESETS).toContain(50)
  })
})

describe('the last sport used', () => {
  it('is hike on a fresh install', () => {
    expect(usePreferencesStore.getInitialState().lastSport).toBe('hike')
  })
  it('is stored when set', () => {
    jest.mocked(AsyncStorage.setItem).mockClear()
    usePreferencesStore.getState().setLastSport('ride')
    expect(usePreferencesStore.getState().lastSport).toBe('ride')
    const [, json] = jest.mocked(AsyncStorage.setItem).mock.calls.at(-1)!
    expect(JSON.parse(json).state.lastSport).toBe('ride')
  })
})

describe('pace or speed per sport', () => {
  beforeEach(() => usePreferencesStore.setState({ paceSpeedBySport: {} }))
  const modeOf = (sport: Sport) => paceSpeedModeOf(sport, usePreferencesStore.getState().paceSpeedBySport)
  const modes = () => Object.fromEntries(SPORT_CODES.map((sport) => [sport, modeOf(sport)]))

  it('with nothing stored, each on-foot sport reads pace and ride reads speed', () => {
    usePreferencesStore.setState(usePreferencesStore.getInitialState())
    expect(modes()).toEqual({ walk: 'pace', hike: 'pace', run: 'pace', 'trail-run': 'pace', ride: 'speed' })
  })
  it('a tap during a ride stores pace for ride and leaves every other sport on its default', () => {
    usePreferencesStore.getState().togglePaceSpeed('ride')
    expect(modes()).toEqual({ walk: 'pace', hike: 'pace', run: 'pace', 'trail-run': 'pace', ride: 'pace' })
  })
  it('each sport reads its own mode, so a change of sport switches the figure to the new sport\'s', () => {
    usePreferencesStore.getState().togglePaceSpeed('run')
    expect(modeOf('hike')).toBe('pace')
    expect(modeOf('run')).toBe('speed')
    expect(modeOf('ride')).toBe('speed')
  })
  it('a second tap returns the sport to its default', () => {
    usePreferencesStore.getState().togglePaceSpeed('hike')
    usePreferencesStore.getState().togglePaceSpeed('hike')
    expect(modeOf('hike')).toBe('pace')
    expect(usePreferencesStore.getState().paceSpeedBySport).toEqual({})
  })
})

describe('the feature switches', () => {
  beforeEach(() => usePreferencesStore.setState({ featureSwitches: {} }))
  const switches = () => usePreferencesStore.getState().featureSwitches

  it('with nothing stored, every feature is on its default', () => {
    expect(usePreferencesStore.getInitialState().featureSwitches).toEqual({})
  })
  it('turning a feature off stores only that difference from the defaults', () => {
    usePreferencesStore.getState().setFeatureOn('effort', false)
    expect(switches()).toEqual({ effort: false })
    expect(featureIsOn('effort', switches())).toBe(false)
    expect(featureIsOn('description', switches())).toBe(true)
  })
  it('turning it back on, its default, removes the entry', () => {
    usePreferencesStore.getState().setFeatureOn('effort', false)
    usePreferencesStore.getState().setFeatureOn('description', false)
    usePreferencesStore.getState().setFeatureOn('effort', true)
    expect(switches()).toEqual({ description: false })
    expect(featureIsOn('effort', switches())).toBe(true)
  })
  it('each turn writes one info line with the feature and its new state', () => {
    jest.mocked(logEvent).mockClear()
    usePreferencesStore.getState().setFeatureOn('description', false)
    usePreferencesStore.getState().setFeatureOn('description', true)
    expect(jest.mocked(logEvent).mock.calls).toEqual([
      ['info', 'settings', 'feature switched', { feature: 'description', on: false }],
      ['info', 'settings', 'feature switched', { feature: 'description', on: true }],
    ])
  })
  it('setting a feature to the state it is in changes and logs nothing', () => {
    jest.mocked(logEvent).mockClear()
    usePreferencesStore.getState().setFeatureOn('effort', true)
    expect(switches()).toEqual({})
    expect(logEvent).not.toHaveBeenCalled()
  })
})

describe('persisted state', () => {
  it('holds only the sports whose mode was changed', () => {
    usePreferencesStore.setState({ paceSpeedBySport: {} })
    jest.mocked(AsyncStorage.setItem).mockClear()
    usePreferencesStore.getState().togglePaceSpeed('ride')
    const [, json] = jest.mocked(AsyncStorage.setItem).mock.calls.at(-1)!
    expect(JSON.parse(json).state.paceSpeedBySport).toEqual({ ride: 'pace' })
  })
  it('holds only the features whose switch differs from its default', () => {
    usePreferencesStore.setState({ featureSwitches: {} })
    jest.mocked(AsyncStorage.setItem).mockClear()
    usePreferencesStore.getState().setFeatureOn('effort', false)
    const [, json] = jest.mocked(AsyncStorage.setItem).mock.calls.at(-1)!
    expect(JSON.parse(json).state.featureSwitches).toEqual({ effort: false })
  })
  it('a write stores the pace/speed modes changed, the feature switches changed, the smoothing and the last sport used, nothing else', () => {
    usePreferencesStore.setState({ paceSpeedBySport: { ride: 'pace' }, featureSwitches: { description: false } })
    jest.mocked(AsyncStorage.setItem).mockClear()
    usePreferencesStore.getState().setElevationSmoothing(100)
    const [key, json] = jest.mocked(AsyncStorage.setItem).mock.calls.at(-1)!
    expect(key).toBe('onfoot-preferences')
    expect(JSON.parse(json).state).toEqual({
      paceSpeedBySport: { ride: 'pace' },
      featureSwitches: { description: false },
      elevationSmoothingMeters: 100,
      lastSport: 'hike',
    })
  })
})

describe('hydration', () => {
  const getItem = jest.mocked(AsyncStorage.getItem)
  const setItem = jest.mocked(AsyncStorage.setItem)
  const persisted = JSON.stringify({
    state: { paceSpeedBySport: { hike: 'speed' }, featureSwitches: { effort: false }, elevationSmoothingMeters: 200, lastSport: 'run' },
    version: 0,
  })
  beforeEach(() => {
    usePreferencesStore.setState({ paceSpeedBySport: {}, featureSwitches: {}, elevationSmoothingMeters: 50, lastSport: 'hike' })
    setItem.mockClear()
  })
  afterEach(() => {
    getItem.mockReset()
    setItem.mockReset()
  })

  it('a failed hydration never writes the defaults over the stored preferences', async () => {
    getItem.mockRejectedValueOnce(new Error('storage unavailable'))
    await usePreferencesStore.persist.rehydrate()
    usePreferencesStore.getState().togglePaceSpeed('hike')
    expect(usePreferencesStore.getState().paceSpeedBySport).toEqual({ hike: 'speed' })
    expect(setItem).not.toHaveBeenCalled()
  })
  it('a failed hydration is logged by its class, and the defaults stay', async () => {
    jest.mocked(logEvent).mockClear()
    getItem.mockRejectedValueOnce(new TypeError('storage unavailable'))
    await usePreferencesStore.persist.rehydrate()
    expect(logEvent).toHaveBeenCalledWith('warn', 'launch', 'preferences hydration failed, defaults used', {
      errorClass: 'TypeError',
    })
    expect(usePreferencesStore.getState().paceSpeedBySport).toEqual({})
    expect(usePreferencesStore.getState().featureSwitches).toEqual({})
  })
  it('restores the pace/speed modes changed', async () => {
    getItem.mockResolvedValueOnce(persisted)
    await usePreferencesStore.persist.rehydrate()
    expect(usePreferencesStore.getState().paceSpeedBySport).toEqual({ hike: 'speed' })
  })
  it('a state written by the old version hydrates without error, every sport on its default', async () => {
    jest.mocked(logEvent).mockClear()
    getItem.mockResolvedValueOnce(
      JSON.stringify({ state: { paceSpeedMode: 'speed', elevationSmoothingMeters: 200, lastSport: 'run' }, version: 0 }),
    )
    await usePreferencesStore.persist.rehydrate()
    expect(logEvent).not.toHaveBeenCalled()
    expect(usePreferencesStore.getState()).not.toHaveProperty('paceSpeedMode')
    expect(usePreferencesStore.getState()).toMatchObject({ paceSpeedBySport: {}, featureSwitches: {}, elevationSmoothingMeters: 200, lastSport: 'run' })
    usePreferencesStore.getState().setElevationSmoothing(25)
    expect(JSON.parse(setItem.mock.calls.at(-1)![1]).state).toEqual({
      paceSpeedBySport: {},
      featureSwitches: {},
      elevationSmoothingMeters: 25,
      lastSport: 'run',
    })
  })
  it('drops a stored pace/speed entry that is not a sport or not a mode', async () => {
    getItem.mockResolvedValueOnce(
      JSON.stringify({ state: { paceSpeedBySport: { ride: 'pace', unicycle: 'speed', run: 'fast' } }, version: 0 }),
    )
    await usePreferencesStore.persist.rehydrate()
    expect(usePreferencesStore.getState().paceSpeedBySport).toEqual({ ride: 'pace' })
  })
  it('restores the feature switches changed', async () => {
    getItem.mockResolvedValueOnce(persisted)
    await usePreferencesStore.persist.rehydrate()
    expect(usePreferencesStore.getState().featureSwitches).toEqual({ effort: false })
  })
  it('drops a stored switch that is not a switchable feature or not a boolean', async () => {
    getItem.mockResolvedValueOnce(
      JSON.stringify({
        state: { featureSwitches: { effort: false, time: false, weather: true, description: 'off', ['__proto__']: false } },
        version: 0,
      }),
    )
    await usePreferencesStore.persist.rehydrate()
    expect(usePreferencesStore.getState().featureSwitches).toEqual({ effort: false })
  })
  it('restores the last sport used', async () => {
    getItem.mockResolvedValueOnce(persisted)
    await usePreferencesStore.persist.rehydrate()
    expect(usePreferencesStore.getState().lastSport).toBe('run')
  })
  it('reads a stored last sport that is not a sport as hike', async () => {
    usePreferencesStore.setState({ lastSport: 'ride' })
    getItem.mockResolvedValueOnce(JSON.stringify({ state: { elevationSmoothingMeters: 200, lastSport: 'unicycle' }, version: 0 }))
    await usePreferencesStore.persist.rehydrate()
    expect(usePreferencesStore.getState().lastSport).toBe('hike')
    expect(usePreferencesStore.getState().elevationSmoothingMeters).toBe(200)
  })
  it('a hydration that lands logs nothing', async () => {
    jest.mocked(logEvent).mockClear()
    getItem.mockResolvedValueOnce(persisted)
    await usePreferencesStore.persist.rehydrate()
    expect(logEvent).not.toHaveBeenCalled()
  })
  it('nothing is written while hydration is pending, and writes resume once it lands', async () => {
    let land: (value: string) => void = () => {}
    getItem.mockReturnValueOnce(new Promise<string>((resolve) => { land = resolve }))
    const hydration = usePreferencesStore.persist.rehydrate()
    usePreferencesStore.getState().setElevationSmoothing(100)
    expect(usePreferencesStore.getState().elevationSmoothingMeters).toBe(100)
    expect(setItem).not.toHaveBeenCalled()
    land(persisted)
    await hydration
    usePreferencesStore.getState().setElevationSmoothing(25)
    expect(setItem).toHaveBeenCalledTimes(1)
    expect(JSON.parse(setItem.mock.calls[0][1]).state).toEqual({
      paceSpeedBySport: { hike: 'speed' },
      featureSwitches: { effort: false },
      elevationSmoothingMeters: 25,
      lastSport: 'run',
    })
  })
})
