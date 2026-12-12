const mockStore = { renameCompanion: jest.fn(), mergeCompanions: jest.fn(), removeCompanion: jest.fn() }

jest.mock('../../../store/companionsStore', () => ({ useCompanionsStore: { getState: () => mockStore } }))
jest.mock('../../../log', () => ({ ...jest.requireActual('../../../log/errorClass'), logEvent: jest.fn() }))

import { logEvent } from '../../../log'
import { deleteCompanion, mergeCompanions, renameCompanion } from '../companionChanges'

beforeEach(() => jest.clearAllMocks())

test("each change is the store's, its answer passed on, and logs no failure", async () => {
  mockStore.renameCompanion.mockResolvedValue({ kind: 'taken', id: 1 })
  await expect(renameCompanion(3, 'Ana')).resolves.toEqual({ kind: 'taken', id: 1 })
  await mergeCompanions(3, 1)
  await deleteCompanion(2)
  expect(mockStore.renameCompanion).toHaveBeenCalledWith(3, 'Ana')
  expect(mockStore.mergeCompanions).toHaveBeenCalledWith(3, 1)
  expect(mockStore.removeCompanion).toHaveBeenCalledWith(2)
  expect(logEvent).not.toHaveBeenCalled()
})

describe('a change that fails', () => {
  test.each([
    ['renaming', () => renameCompanion(1, 'Anna'), mockStore.renameCompanion, 'renaming the companion failed', { id: 1 }],
    ['merging', () => mergeCompanions(1, 2), mockStore.mergeCompanions, 'merging the companions failed', { fromId: 1, intoId: 2 }],
    ['deleting', () => deleteCompanion(1), mockStore.removeCompanion, 'deleting the companion failed', { id: 1 }],
  ] as const)('%s reaches its caller and logs an error line with the ids, never a name', async (_, change, write, message, ids) => {
    write.mockRejectedValue(new TypeError('disk'))
    await expect(change()).rejects.toThrow('disk')
    expect(logEvent).toHaveBeenCalledWith('error', 'error', message, { ...ids, errorClass: 'TypeError' })
  })
})
