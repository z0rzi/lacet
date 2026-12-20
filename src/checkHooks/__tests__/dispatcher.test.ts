jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))

import { logEvent } from '../../log'
import { createDispatcher, deliverReply } from '../dispatcher'
import { hook, mapInFront, ok, okThenRestart, onCheckCopy, refused, type AppView } from '../hook'
import type { Loading } from '../reply'

interface FakeCores {
  side(): 'owner' | 'copy'
  deleteTrail(id: number): Promise<'deleted' | 'gone'>
  slow(): Promise<string>
}

const deleted: number[] = []
let releaseSlow: (value: string) => void = () => {}
let side: 'owner' | 'copy' = 'copy'

const cores: FakeCores = {
  side: () => side,
  deleteTrail: async (id) => {
    if (id === 3) return 'gone'
    deleted.push(id)
    return 'deleted'
  },
  slow: () => new Promise((resolve) => (releaseSlow = resolve)),
}

const trailId = (args: Record<string, unknown>): { id: number } => {
  if (typeof args.id !== 'number') throw new Error('expected a numeric id')
  return { id: args.id }
}

const HOOKS = {
  ping: hook<object, FakeCores>({
    parse: () => ({}),
    guards: [],
    run: (_args, _cores, app) => ok({ screen: app.screen }),
  }),
  'delete-trail': hook<{ id: number }, FakeCores>({
    parse: trailId,
    guards: [onCheckCopy, mapInFront],
    run: async ({ id }, c) => ((await c.deleteTrail(id)) === 'deleted' ? ok({ id }) : refused(`no trail ${id}`)),
  }),
  slow: hook<object, FakeCores>({
    parse: () => ({}),
    guards: [],
    run: async (_args, c) => ok(await c.slow()),
  }),
  'change-side': hook<object, FakeCores>({
    parse: () => ({}),
    guards: [],
    waitsOnlyFor: ['recording'],
    run: () => okThenRestart({ saved: 31 }),
  }),
  broken: hook<object, FakeCores>({
    parse: () => ({}),
    guards: [],
    run: () => {
      throw new TypeError('disk full')
    },
  }),
}

let view: AppView
const dispatch = (hookName: string, args: unknown = {}) =>
  createDispatcherUnderTest()({ hook: hookName, args: JSON.stringify(args) })

let dispatcher: ReturnType<typeof createDispatcher<FakeCores>> | null = null
function createDispatcherUnderTest() {
  dispatcher ??= createDispatcher({ hooks: HOOKS, cores, app: () => view })
  return dispatcher
}

beforeEach(() => {
  jest.mocked(logEvent).mockClear()
  deleted.length = 0
  side = 'copy'
  dispatcher = null
  view = { screen: '/', loading: [] }
})

describe('a hook the app knows', () => {
  it('answers ok with its data', async () => {
    view = { screen: '/trails', loading: [] }
    await expect(dispatch('ping')).resolves.toEqual({ reply: 'ok', data: { screen: '/trails' } })
  })

  it('passes a core refusal through', async () => {
    await expect(dispatch('delete-trail', { id: 3 })).resolves.toEqual({ reply: 'refused', reason: 'no trail 3' })
  })

  it('answers a core that throws with its message, and the app keeps answering', async () => {
    await expect(dispatch('broken')).resolves.toEqual({ reply: 'refused', reason: 'disk full' })
    await expect(dispatch('ping')).resolves.toMatchObject({ reply: 'ok' })
  })
})

describe('what the dispatcher refuses itself', () => {
  it('refuses an unknown hook, naming it', async () => {
    await expect(dispatch('format-disk')).resolves.toEqual({ reply: 'refused', reason: 'unknown hook "format-disk"' })
  })

  it('refuses arguments that are not a JSON object', async () => {
    const answer = createDispatcherUnderTest()
    await expect(answer({ hook: 'ping', args: '{"id":' })).resolves.toEqual({ reply: 'refused', reason: 'the arguments are not a JSON object' })
    await expect(answer({ hook: 'ping', args: '[1]' })).resolves.toEqual({ reply: 'refused', reason: 'the arguments are not a JSON object' })
  })

  it('refuses arguments the hook cannot read, with its reason', async () => {
    await expect(dispatch('delete-trail', { id: 'one' })).resolves.toEqual({ reply: 'refused', reason: 'expected a numeric id' })
  })

  it('refuses a hook while another runs, then answers the next one', async () => {
    const first = dispatch('slow')
    await expect(dispatch('ping')).resolves.toEqual({ reply: 'refused', reason: 'busy: another hook is running; send it again' })
    releaseSlow('done')
    await expect(first).resolves.toEqual({ reply: 'ok', data: 'done' })
    await expect(dispatch('ping')).resolves.toMatchObject({ reply: 'ok' })
  })
})

describe('readiness', () => {
  const stillLoading: { loading: Loading[] }[] = [
    { loading: ['launch'] },
    { loading: ['trails', 'activities'] },
    { loading: ['offline packs'] },
    { loading: ['recording'] },
  ]
  it.each(stillLoading)(
    'answers not-ready with what still loads: $loading',
    async ({ loading }) => {
      view = { screen: '/', loading }
      await expect(dispatch('ping')).resolves.toEqual({ reply: 'not-ready', loading })
    },
  )

  it('has a hook that waits for one thing wait for that alone', async () => {
    view = { screen: '/', loading: ['trails', 'recording'] }
    await expect(dispatch('change-side')).resolves.toEqual({ reply: 'not-ready', loading: ['recording'] })
    view = { screen: '/', loading: ['trails', 'offline packs'] }
    await expect(dispatch('change-side')).resolves.toMatchObject({ reply: 'ok' })
  })

  it('runs nothing before the app is ready', async () => {
    view = { screen: '/', loading: ['trails'] }
    await dispatch('delete-trail', { id: 1 })
    expect(deleted).toEqual([])
  })
})

describe("an app whose database did not open", () => {
  beforeEach(() => {
    view = { screen: null, loading: ['launch', 'trails'], databaseError: 'file is not a database' }
  })

  it('refuses a hook with that cause, rather than answering not-ready for ever', async () => {
    await expect(dispatch('ping')).resolves.toEqual({ reply: 'refused', reason: 'the database did not open: file is not a database' })
  })

  it('runs the hook that does without it', async () => {
    await expect(dispatch('change-side')).resolves.toMatchObject({ reply: 'ok', data: { saved: 31 } })
  })

})

describe('the guards', () => {
  it('refuses a write unless the map is in front, naming the screen', async () => {
    view = { screen: '/activity/save', loading: [] }
    await expect(dispatch('delete-trail', { id: 1 })).resolves.toEqual({
      reply: 'refused',
      reason: 'the map must be in front, not /activity/save',
    })
    expect(deleted).toEqual([])
  })

  it("refuses a write on the owner's data", async () => {
    side = 'owner'
    await expect(dispatch('delete-trail', { id: 1 })).resolves.toEqual({
      reply: 'refused',
      reason: "the app is on the owner's data, not on a check copy",
    })
    expect(deleted).toEqual([])
  })

  it('runs a write on the copy with the map in front', async () => {
    await expect(dispatch('delete-trail', { id: 1 })).resolves.toEqual({ reply: 'ok', data: { id: 1 } })
    expect(deleted).toEqual([1])
  })
})

describe('the debug log', () => {
  const lines = () => jest.mocked(logEvent).mock.calls

  it('writes one hooks line per hook, its name and outcome and no data', async () => {
    await dispatch('ping')
    await dispatch('delete-trail', { id: 3 })
    view = { screen: '/', loading: ['launch'] }
    await dispatch('ping')
    expect(lines()).toEqual([
      ['info', 'hooks', 'hook ping ok'],
      ['info', 'hooks', 'hook delete-trail refused'],
      ['info', 'hooks', 'hook ping not-ready'],
    ])
  })

  it('names neither an unknown hook nor what a busy one asked', async () => {
    await dispatch('format-disk')
    const first = dispatch('slow')
    await dispatch('ping')
    releaseSlow('done')
    await first
    expect(lines()).toEqual([
      ['info', 'hooks', 'hook (unknown) refused'],
      ['info', 'hooks', 'hook ping busy'],
      ['info', 'hooks', 'hook slow ok'],
    ])
  })

  it('logs arguments it cannot read as refused, not failed', async () => {
    await dispatch('delete-trail', { id: 'one' })
    expect(lines()).toEqual([['info', 'hooks', 'hook delete-trail refused']])
  })

  it('logs a throw as failed with its class', async () => {
    await dispatch('broken')
    expect(lines()).toEqual([['warn', 'hooks', 'hook broken failed', { errorClass: 'TypeError' }]])
  })
})

const noRestart = () => Promise.reject(new Error('no restart expected'))

describe('the reply handed to the receiver', () => {
  it('is the answer as the toolkit reads it', async () => {
    const delivered: string[] = []
    await deliverReply(dispatch('ping'), (text) => delivered.push(text), noRestart)
    expect(delivered).toEqual(['{"reply":"ok","data":{"screen":"/"}}'])
  })

  it('logs a receiver that throws on it, with its class, as no one else learns of it', async () => {
    await expect(
      deliverReply(dispatch('ping'), () => {
        throw new RangeError('no pending broadcast')
      }, noRestart),
    ).resolves.toBeUndefined()
    expect(jest.mocked(logEvent).mock.calls).toEqual([
      ['info', 'hooks', 'hook ping ok'],
      ['warn', 'hooks', 'hook reply failed', { errorClass: 'RangeError' }],
    ])
  })

  it('goes before the restart of a hook that changes the side', async () => {
    const order: string[] = []
    await deliverReply(dispatch('change-side'), (text) => order.push(text), async () => void order.push('restart'))
    expect(order).toEqual(['{"reply":"ok","data":{"saved":31},"restarts":true}', 'restart'])
  })

  it('that throws does not stop the restart, as the side has changed', async () => {
    const restart = jest.fn(async () => {})
    await deliverReply(
      dispatch('change-side'),
      () => {
        throw new RangeError('no pending broadcast')
      },
      restart,
    )
    expect(restart).toHaveBeenCalledTimes(1)
  })

  it('logs a restart that fails, as the app stays on the side it left', async () => {
    await deliverReply(dispatch('change-side'), () => {}, async () => Promise.reject(new TypeError('no activity')))
    expect(jest.mocked(logEvent)).toHaveBeenLastCalledWith('error', 'hooks', 'restart on the other side failed', { errorClass: 'TypeError' })
  })
})
