jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), ...jest.requireActual('../../log/decimals'), logEvent: jest.fn() }))
jest.mock('../../async/nextFrame', () => ({ nextFrame: jest.fn() }))
jest.mock('../../data/activities', () => ({ activitiesRepository: { listOverviewRows: jest.fn(), getActivity: jest.fn() } }))
jest.mock('../../data/trails', () => ({ trailsRepository: { getTrail: jest.fn() } }))

import { nextFrame } from '../../async/nextFrame'
import { activitiesRepository, type Activity } from '../../data/activities'
import { routeDisplay, trailAhead } from '../../elevation'
import type { Sport } from '../../sport/sport'
import { useActivitiesStore } from '../../store/activitiesStore'
import { formatTrailAhead } from '../../trails/format'
import { selectCompanionCurves, selectCurve, useCurveStore } from '../curveStore'
import { movingTimes } from '../movingTimes'
import { changeActivities, forgetCurves, hideAll, holdReads, logged, saveHistory, settle, show } from './support/curveStore'
import { overviewRow, saved } from './support/savedActivities'
import { walk } from './support/walks'

const DAY = 24 * 3600 * 1000

const repo = jest.mocked(activitiesRepository)
const frame = jest.mocked(nextFrame)

// An outing saved `id` days ago with `people`, 3 km up at `up` times Tobler's time and 3 km down at `down` times.
const outing = (id: number, { up, down }: { up: number; down: number }, people: string[] = [], sport: Sport = 'hike'): Activity => ({
  ...saved(id, 1, sport),
  startedAt: Date.now() - id * DAY,
  people,
  geometry: {
    segments: [
      walk([{ meters: 3000, grade: 0.1, factor: up }]),
      walk([{ meters: 3000, grade: -0.1, factor: down }], { meters: 9000, seconds: 20000 }),
    ],
  },
})
const even = (factor: number) => ({ up: factor, down: factor })

// Each takes 1 h at Tobler's time.
const TRAILS = {
  climb: routeDisplay('trail', [walk([{ meters: 3550, grade: 0.1 }])], 0)!,
  descent: routeDisplay('trail', [walk([{ meters: 5040, grade: -0.1 }])], 0)!,
}

// The time the card gives to the end of a trail, with the `~` of a Rough time.
const timeOn = (trail: keyof typeof TRAILS, company: string[], { sport = 'hike' as Sport, form = 1 } = {}) => {
  const state = useCurveStore.getState()
  const times = movingTimes(selectCurve(sport)(state), form, selectCompanionCurves(sport, company)(state))
  return /^Trail end in (.*) \(/.exec(formatTrailAhead(trailAhead(TRAILS[trail], 0, times))[0].text)?.[1] ?? null
}

// The walker alone, at Tobler's times: often enough to be the faster half whoever else they go with.
const ALONE = [1, 2, 3, 4, 5, 6].map((id) => outing(id, even(1)))
const blind = (activity: Activity): Activity => ({
  ...activity,
  geometry: { segments: activity.geometry.segments.map((points) => points.map((p) => ({ ...p, ele: null }))) },
})

beforeEach(() => {
  jest.clearAllMocks()
  frame.mockImplementation(async () => {})
  forgetCurves()
})

afterEach(hideAll)

describe('the times with company', () => {
  it('take the companion where they are slower, and the walker elsewhere', async () => {
    saveHistory([...ALONE, outing(11, { up: 2, down: 1 }, ['Ash'])])
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('2 h 00')
    expect(timeOn('descent', ['Ash'])).toBe('1 h 00')
    expect(timeOn('climb', [])).toBe('1 h 00')
  })

  it.each([
    ['as fast', 1, '1 h 00'],
    ['faster', 0.8, '48 min'],
  ])("are the walker's with a companion %s", async (_, factor, time) => {
    const together = [11, 12, 13].map((id) => outing(id, even(factor), ['Ash']))
    saveHistory([...ALONE.slice(0, 3), ...together])
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe(time)
    expect(timeOn('climb', [])).toBe(time)
  })

  it("are the walker's with a companion only seen in a group and faster than them, and not rough", async () => {
    // The walker's faster half is the outing in the group and two at their own times.
    saveHistory([...ALONE, outing(11, even(0.7), ['Ash', 'Birch'])])
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('54 min')
  })

  it('take the slowest of two companions on each slope', async () => {
    const history = [...ALONE, outing(11, { up: 2, down: 1.2 }, ['Ash']), outing(12, { up: 1.2, down: 1.5 }, ['Birch'])]
    saveHistory(history)
    show('hike', ['Ash', 'Birch'])
    await settle()
    expect(timeOn('climb', ['Ash', 'Birch'])).toBe('2 h 00')
    expect(timeOn('descent', ['Ash', 'Birch'])).toBe('1 h 30')
    expect(timeOn('climb', ['Birch'])).toBe('1 h 12')
  })

  it("bend the walker's curve by the Form, and no companion's", async () => {
    saveHistory([...ALONE, outing(11, even(1.5), ['Ash'])])
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'], { form: 1.2 })).toBe('1 h 30')
    expect(timeOn('climb', ['Ash'], { form: 2 })).toBe('2 h 00')
  })

  it("read a companion from the faster half of their outings", async () => {
    saveHistory([...ALONE, ...[3, 1.5, 3, 1.5].map((factor, i) => outing(11 + i, even(factor), ['Ash']))])
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 30')
  })

  it("read a companion from their last 6 months, and from their last 5 outings whatever their age", async () => {
    const old = (id: number, factor: number) => outing(id, even(factor), ['Ash'])
    const recent = [11, 12, 13, 14].map((id) => old(id, 2))
    saveHistory([...ALONE, ...recent, old(400, 1.5)])
    show('hike', ['Ash'])
    await settle()
    // The faster two of five, the old one among them.
    expect(timeOn('climb', ['Ash'])).toBe('1 h 45')

    saveHistory([...ALONE, ...recent, old(15, 2), old(400, 1.5)])
    changeActivities()
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('2 h 00')
  })

  it('match a companion by the key of their name', async () => {
    saveHistory([...ALONE, outing(11, even(1.5), ['Ash'])])
    show('hike', [' ASH '])
    await settle()
    expect(timeOn('climb', ['ash', 'Ash'])).toBe('1 h 30')
  })

  it("are the walker's with a companion who has no qualifying outing in the sport", async () => {
    const runs = [21, 22, 23].map((id) => outing(id, even(0.6), [], 'run'))
    const together = outing(11, even(2), ['Ash'])
    saveHistory([...ALONE, ...runs, together, blind(outing(24, even(2), ['Ash'], 'run'))])
    show('run', ['Ash'])
    show('hike', ['Ash', 'Birch'])
    await settle()
    expect(timeOn('climb', ['Ash'], { sport: 'run' })).toBe('36 min')
    expect(timeOn('climb', ['Birch'])).toBe('1 h 00')
    expect(timeOn('climb', ['Ash'])).toBe('2 h 00')
  })

  it('are none for a walker with no curve, whatever the company', async () => {
    // The ride with Ash is older than the walker's 20 most recent.
    const rides = Array.from({ length: 20 }, (_, i) => blind(outing(i + 1, even(1), [], 'ride')))
    saveHistory([...rides, outing(30, even(1), ['Ash'], 'ride')])
    show('ride', ['Ash'])
    await settle()
    expect(selectCompanionCurves('ride', ['Ash'])(useCurveStore.getState())).toHaveLength(1)
    expect(timeOn('climb', ['Ash'], { sport: 'ride' })).toBeNull()
  })
})

describe('a companion who never set the pace', () => {
  const inGroup = (id: number, factor: number) => outing(id, even(factor), ['Ash', 'Birch'])

  it.each([
    ['only seen in a group', [inGroup(11, 1.5)], '~1 h 30'],
    ["seen alone at the walker's own times", [outing(11, even(1), ['Ash']), ...[12, 13, 14].map((id) => inGroup(id, 2))], '~1 h 30'],
    ['seen alone on too little ground measured', [inGroup(11, 1.5), blind(outing(12, even(2), ['Ash']))], '~1 h 30'],
    ["seen alone, slower than the walker's curve gives", [inGroup(11, 1.5), outing(12, even(1.5), ['Ash'])], '1 h 30'],
    ['no slower than the walker', [inGroup(11, 1)], '1 h 00'],
  ])('%s', async (_, together, time) => {
    saveHistory([...ALONE, ...together])
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe(time)
    expect(timeOn('climb', [])).toBe('1 h 00')
  })

  it('makes every line rough when slower on one slope only', async () => {
    saveHistory([...ALONE, outing(11, { up: 1, down: 1.5 }, ['Ash', 'Birch'])])
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('~1 h 00')
  })
})

describe('reading the curves', () => {
  const readIds = () => repo.getActivity.mock.calls.map(([id]) => id)

  it('reads each outing once, whichever curves it serves, with a frame between two', async () => {
    const all = [outing(1, even(1)), outing(2, even(1.5), ['Ash', 'Birch']), outing(3, even(1.5), ['Ash']), outing(400, even(1.5), ['Ash'])]
    // Five in the window leave the oldest one to Ash's curve alone.
    saveHistory([...all, outing(4, even(1)), outing(5, even(1))])
    const steps: (number | 'frame')[] = []
    const { getActivity } = repo
    const read = getActivity.getMockImplementation()!
    getActivity.mockImplementation((id) => {
      steps.push(id)
      return read(id)
    })
    frame.mockImplementation(async () => {
      steps.push('frame')
    })
    show('hike', ['Ash', 'Birch'])
    await settle()
    expect(steps).toEqual([1, 'frame', 2, 'frame', 3, 'frame', 4, 'frame', 5, 'frame', 400])
    expect(repo.listOverviewRows).toHaveBeenCalledTimes(1)
  })

  it("a companion who joins is read alone, and one read before is not read again", async () => {
    saveHistory([...ALONE, outing(11, even(1.5), ['Ash']), outing(12, even(2), ['Birch'])])
    show('hike', ['Ash'])()
    await settle()
    repo.getActivity.mockClear()
    show('hike', ['Ash', 'Birch'])
    await settle()
    expect(readIds()).toEqual([12])
    expect(timeOn('climb', ['Ash', 'Birch'])).toBe('2 h 00')
  })

  it("a companion who joins while the walker's outings are read waits for the walker's curve", async () => {
    // Alone with Ash the walker was slower than their own curve, and faster than the formula.
    const history = [...[1, 2, 3, 4, 5, 6].map((id) => outing(id, even(0.6))), outing(11, even(0.9), ['Ash'])]
    saveHistory(history)
    show('hike')
    show('hike', ['Ash'])
    await settle()
    expect(logged('info')).toEqual([
      ['info', 'recording', 'personal curve read', expect.anything()],
      ['info', 'recording', 'companion curve read', expect.objectContaining({ setThePace: true })],
    ])
  })

  it("gives the walker's times until the companion's curve is read", async () => {
    const history = [...ALONE, outing(11, even(1.5), ['Ash'])]
    saveHistory(history)
    show('hike')
    await settle()
    let answer!: () => void
    repo.getActivity.mockImplementation(() => new Promise((resolve) => { answer = () => resolve(history[6]) }))
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 00')
    answer()
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 30')
  })
})

describe('following the activities', () => {
  const apart = [...ALONE, outing(11, even(2), ['Ash']), outing(12, even(1.5), ['Aspen'])]
  const merged = apart.map((a) => (a.people.length > 0 ? { ...a, people: ['Ash'] } : a))

  it('after a merge, the curve on screen is that of the outings together', async () => {
    saveHistory(apart)
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('2 h 00')
    saveHistory(merged)
    await useActivitiesStore.getState().republish()
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 30')
  })

  it('a curve off screen is read when next asked, the one held in use until then', async () => {
    saveHistory(apart)
    show('hike', ['Ash'])()
    show('hike')
    await settle()
    saveHistory(merged)
    changeActivities()
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('2 h 00')
    show('hike', ['Ash'])
    expect(timeOn('climb', ['Ash'])).toBe('2 h 00')
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 30')
  })

  it('a deleted companion adds nothing', async () => {
    saveHistory(apart)
    show('hike', ['Ash'])
    await settle()
    saveHistory(apart.map((a) => ({ ...a, people: [] })))
    changeActivities()
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 00')
  })

  it('a read overtaken by a later one is dropped, and logs no line', async () => {
    saveHistory(apart)
    const answers = holdReads()
    show('hike', ['Ash'])
    changeActivities()
    answers[1](merged)
    await settle()
    answers[0](apart)
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 30')
    expect(logged('info')).toHaveLength(2)
  })
})

describe('the line each read logs', () => {
  it('says what the curve was learned from and whether they have set the pace, with no name, date or coordinate', async () => {
    saveHistory([...ALONE, outing(11, even(1.5), ['Ash']), outing(12, even(2), ['Ash', 'Birch'])])
    show('hike', ['Ash', 'Birch', 'Cedar'])
    await settle()
    const line = (qualified: number, factor: number, setThePace: boolean) => {
      const whole = expect.closeTo(factor, 2)
      return ['info', 'recording', 'companion curve read', {
        sport: 'hike',
        qualified,
        counted: Math.min(qualified, 1),
        wholeFactor: whole,
        multipliers: { steepDown: whole, gentleDown: whole, flat: whole, gentleUp: whole, steepUp: whole },
        setThePace,
        ms: expect.any(Number),
      }]
    }
    expect(logged('info')).toEqual([
      ['info', 'recording', 'personal curve read', expect.anything()],
      line(2, 1.5, true),
      line(1, 2, false),
      line(0, 1, false),
    ])
  })
})

describe('a failed read', () => {
  const failed = ['warn', 'recording', 'companion curve read failed', { errorClass: 'TypeError' }]
  // Outside the walker's 20 most recent, the one with Ash serves Ash's curve alone.
  const walker = Array.from({ length: 20 }, (_, i) => outing(i + 1, even(1.2)))
  const history = [...walker, outing(30, even(1.8), ['Ash'])]
  const failOn = (failing: number) =>
    repo.getActivity.mockImplementation(async (id) => {
      if (id === failing) throw new TypeError('45.123,6.456')
      return history.find((a) => a.id === id) ?? null
    })

  it("leaves the walker's own times and a warning, and the next ask tries again", async () => {
    saveHistory(history)
    failOn(30)
    show('hike', ['Ash'])()
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 12')
    expect(logged('warn')).toEqual([failed])

    saveHistory(history)
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 48')
  })

  it("after one that landed, leaves the walker's own times too", async () => {
    saveHistory(history)
    show('hike', ['Ash'])
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 48')
    failOn(30)
    changeActivities()
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 12')
    expect(logged('warn')).toEqual([failed])
  })

  it("while it waits for the walker's, is told by its warning alone", async () => {
    saveHistory(history)
    let answer!: () => void
    repo.listOverviewRows.mockImplementationOnce(() => new Promise((resolve) => {
      answer = () => resolve(history.map(overviewRow))
    }))
    const unhandled = jest.fn()
    process.on('unhandledRejection', unhandled)
    show('hike')
    repo.listOverviewRows.mockRejectedValueOnce(new TypeError('database is locked'))
    show('hike', ['Ash'])
    await settle()
    answer()
    await settle()
    process.off('unhandledRejection', unhandled)
    expect(unhandled).not.toHaveBeenCalled()
    expect(logged('warn')).toEqual([failed])
    expect(timeOn('climb', ['Ash'])).toBe('1 h 12')
  })

  it("overtaken, leaves the later one's curve", async () => {
    saveHistory(history)
    let failFirst!: () => void
    repo.listOverviewRows.mockImplementationOnce(() => new Promise((_, reject) => {
      failFirst = () => reject(new TypeError('database is locked'))
    }))
    show('hike', ['Ash'])
    changeActivities()
    await settle()
    failFirst()
    await settle()
    expect(timeOn('climb', ['Ash'])).toBe('1 h 48')
  })
})
