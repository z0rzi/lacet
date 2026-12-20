import type { DataSide } from '../sides'

const otherSide: DataSide = {
  name: 'copy', databaseName: 'other.db', settingKey: (name) => `other:${name}`, settingName: (key) => key.replace('other:', ''),
}
const calls: string[] = []

jest.mock('expo-sqlite', () => ({
  openDatabaseSync: (name: string) => {
    calls.push(`open ${name}`)
    return {}
  },
}))
jest.mock('../../../checkHooks/chosenSide', () => ({
  chosenSide: () => {
    calls.push('choose')
    return otherSide
  },
}))

const flagBefore = process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS
const setFlag = (value: string | undefined) => {
  if (value === undefined) delete process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS
  else process.env.EXPO_PUBLIC_DEBUG_CHECK_HOOKS = value
}
beforeEach(() => {
  calls.length = 0
})
afterEach(() => setFlag(flagBefore))

// A start of the app: the database client loaded afresh in a build with or without the flag.
const started = (flag: string | undefined) => {
  setFlag(flag)
  let side!: DataSide
  jest.isolateModules(() => {
    /* eslint-disable @typescript-eslint/no-require-imports -- jest.isolateModules needs a synchronous load, and this jest setup rejects dynamic import() */
    require('../../db/client')
    side = (require('../openedSide') as typeof import('../openedSide')).openedSide
    /* eslint-enable @typescript-eslint/no-require-imports */
  })
  return side
}

describe('which data the app opens', () => {
  it("without the check hooks, the owner's database and the present settings' keys, with nothing asked of the guarded code", () => {
    const side = started(undefined)
    expect(calls).toEqual(['open onfoot.db'])
    expect(side.settingKey('onfoot-preferences')).toBe('onfoot-preferences')
  })

  it('with another value of the flag, the same', () => {
    started('0')
    expect(calls).toEqual(['open onfoot.db'])
  })

  it('with the check hooks, the side they choose, known before the database opens and chosen once', () => {
    const side = started('1')
    expect(calls).toEqual(['choose', 'open other.db'])
    expect(side.settingKey('onfoot-preferences')).toBe('other:onfoot-preferences')
  })
})

describe('the side the check hooks choose', () => {
  it("is the owner's data with no check copy open", () => {
    const { chosenSide } = jest.requireActual<typeof import('../../../checkHooks/chosenSide')>('../../../checkHooks/chosenSide')
    expect(chosenSide().databaseName).toBe('onfoot.db')
    expect(chosenSide().settingKey('onfoot-map')).toBe('onfoot-map')
  })
})
