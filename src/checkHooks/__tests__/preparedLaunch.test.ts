jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../splash', () => ({ prepareNextSplash: jest.fn(async () => {}) }))
jest.mock('../../../modules/check-hooks', () => ({ keepReadinessHold: jest.fn(), takeReadinessHold: jest.fn() }))

import * as native from '../../../modules/check-hooks'
import { logEvent } from '../../log'
import { prepareNextSplash } from '../../splash'
import { prepareLaunch, takePreparedHold } from '../preparedLaunch'

// What the native part keeps from one launch to the next.
let kept: number

beforeEach(() => {
  jest.clearAllMocks()
  kept = 0
  jest.mocked(native.keepReadinessHold).mockImplementation((ms) => {
    kept = ms
  })
  jest.mocked(native.takeReadinessHold).mockImplementation(() => {
    const ms = kept
    kept = 0
    return ms
  })
})

test('a launch nothing was prepared for is not held back', () => {
  expect(takePreparedHold()).toBe(0)
})

test('a prepared launch shows its splash and is held back, and the one after is not', async () => {
  await prepareLaunch({ splash: 'still', holdMs: 3000 })
  expect(prepareNextSplash).toHaveBeenCalledWith('still')
  expect(takePreparedHold()).toBe(3000)
  expect(takePreparedHold()).toBe(0)
})

test('the last request is the one that counts', async () => {
  await prepareLaunch({ splash: 'normal', holdMs: 3000 })
  await prepareLaunch({ splash: 'normal', holdMs: 0 })
  expect(takePreparedHold()).toBe(0)
})

test('a refused splash prepares nothing and says why', async () => {
  jest.mocked(prepareNextSplash).mockRejectedValueOnce(new Error('the splash module is missing'))
  await expect(prepareLaunch({ splash: 'still', holdMs: 3000 })).rejects.toThrow('the splash module is missing')
  expect(takePreparedHold()).toBe(0)
})

test('a hold that cannot be read holds nothing back, so the splash always goes', () => {
  jest.mocked(native.takeReadinessHold).mockImplementation(() => {
    throw new RangeError('storage')
  })
  expect(takePreparedHold()).toBe(0)
  expect(logEvent).toHaveBeenCalledWith('warn', 'hooks', 'reading the prepared launch failed', { errorClass: 'RangeError' })
})
