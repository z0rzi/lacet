const mockStores = new Map<string, { rename: jest.Mock; merge: jest.Mock; remove: jest.Mock }>()
function mockStore(pair: string) {
  if (!mockStores.has(pair)) mockStores.set(pair, { rename: jest.fn(), merge: jest.fn(), remove: jest.fn() })
  return mockStores.get(pair)!
}

jest.mock('../namesStore', () => ({
  NAMES_STORES: new Proxy({}, { get: (_, pair: string) => ({ getState: () => mockStore(pair) }) }),
}))
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))

import type { NamedLinksPairCode } from '../../fields/storedFields'
import { logEvent } from '../../log'
import { loggedNameChanges } from '../loggedNameChanges'

// Each pair's failure lines, word for word.
const FAILURES: Record<NamedLinksPairCode, { renaming: string; merging: string; deleting: string }> = {
  companions: {
    renaming: 'renaming the companion failed',
    merging: 'merging the companions failed',
    deleting: 'deleting the companion failed',
  },
  tags: {
    renaming: 'renaming the tag failed',
    merging: 'merging the tags failed',
    deleting: 'deleting the tag failed',
  },
}

describe.each(Object.entries(FAILURES) as [NamedLinksPairCode, (typeof FAILURES)[NamedLinksPairCode]][])("the %s' changes", (pair, failures) => {
  const changes = loggedNameChanges(pair)
  const store = mockStore(pair)

  beforeEach(() => jest.clearAllMocks())

  test("each change is the store's, its answer passed on, and logs no failure", async () => {
    store.rename.mockResolvedValue({ kind: 'taken', id: 1 })
    await expect(changes.rename(3, 'Ana')).resolves.toEqual({ kind: 'taken', id: 1 })
    await changes.merge(3, 1)
    await changes.remove(2)
    expect(store.rename).toHaveBeenCalledWith(3, 'Ana')
    expect(store.merge).toHaveBeenCalledWith(3, 1)
    expect(store.remove).toHaveBeenCalledWith(2)
    expect(logEvent).not.toHaveBeenCalled()
  })

  describe('a change that fails', () => {
    test.each([
      ['renaming', () => changes.rename(1, 'Anna'), store.rename, failures.renaming, { id: 1 }],
      ['merging', () => changes.merge(1, 2), store.merge, failures.merging, { fromId: 1, intoId: 2 }],
      ['deleting', () => changes.remove(1), store.remove, failures.deleting, { id: 1 }],
    ] as const)('%s reaches its caller and logs an error line with the ids, never a name', async (_, change, write, message, ids) => {
      write.mockRejectedValue(new TypeError('disk'))
      await expect(change()).rejects.toThrow('disk')
      expect(logEvent).toHaveBeenCalledWith('error', 'error', message, { ...ids, errorClass: 'TypeError' })
    })
  })
})
