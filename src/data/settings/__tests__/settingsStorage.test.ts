jest.mock('../../../log', () => ({ ...jest.requireActual('../../../log/errorClass'), logEvent: jest.fn() }))

import AsyncStorage from '@react-native-async-storage/async-storage'
import { agentSessionRecord } from '../../../checkHooks/agentSession'
import { usePreferencesStore } from '../../../settings/preferencesStore'
import { useMapStore } from '../../../store/mapStore'
import { openedSide } from '../../side/openedSide'
import { settingsStorage } from '../settingsStorage'

const storage = jest.mocked(AsyncStorage)
let stored: Map<string, string>

beforeEach(() => {
  stored = new Map()
  storage.getItem.mockImplementation(async (key) => stored.get(key) ?? null)
  storage.setItem.mockImplementation(async (key, value) => {
    stored.set(key, value)
  })
  storage.removeItem.mockImplementation(async (key) => {
    stored.delete(key)
  })
  storage.getAllKeys.mockImplementation(async () => [...stored.keys()])
  storage.multiGet.mockImplementation(async (keys) => keys.map((key) => [key, stored.get(key) ?? null]))
})
afterEach(() => {
  jest.restoreAllMocks()
})

const writeEverySetting = async () => {
  await usePreferencesStore.persist.rehydrate()
  await useMapStore.persist.rehydrate()
  usePreferencesStore.getState().setLastSport('ride')
  useMapStore.getState().setMapStyle('satellite')
  await agentSessionRecord.keep(42)
}

describe('the stored settings', () => {
  it("keep their present keys on the owner's data", async () => {
    await writeEverySetting()
    expect([...stored.keys()].sort()).toEqual(['onfoot-agent-session', 'onfoot-map', 'onfoot-preferences'])
  })

  it('are all read, written and removed on the side the app opened', async () => {
    jest.spyOn(openedSide, 'settingKey').mockImplementation((name) => `other:${name}`)
    const owners = JSON.stringify({ state: { lastSport: 'run' }, version: 0 })
    stored.set('onfoot-preferences', owners)
    stored.set('other:onfoot-preferences', JSON.stringify({ state: { lastSport: 'walk' }, version: 0 }))

    await usePreferencesStore.persist.rehydrate()
    expect(usePreferencesStore.getState().lastSport).toBe('walk')

    await writeEverySetting()
    expect([...stored.keys()].sort()).toEqual([
      'onfoot-preferences',
      'other:onfoot-agent-session',
      'other:onfoot-map',
      'other:onfoot-preferences',
    ])
    expect(stored.get('onfoot-preferences')).toBe(owners)

    await agentSessionRecord.drop()
    expect(stored.has('other:onfoot-agent-session')).toBe(false)
  })

  it('are listed whole, each with its text', async () => {
    stored.set('onfoot-map', 'a').set('onfoot-preferences', 'b')
    await expect(settingsStorage.entries()).resolves.toEqual([
      ['onfoot-map', 'a'],
      ['onfoot-preferences', 'b'],
    ])
  })

  it("leave out another side's when listed", async () => {
    stored.set('onfoot-map', 'a').set('other:onfoot-map', 'b')
    await expect(settingsStorage.entries()).resolves.toEqual([['onfoot-map', 'a']])
  })
})
