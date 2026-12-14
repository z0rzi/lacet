jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), ...jest.requireActual('../../log/decimals'), logEvent: jest.fn() }))
jest.mock('../../async/nextFrame', () => ({ nextFrame: jest.fn() }))
jest.mock('../../data/activities', () => ({
  activitiesRepository: { listOverviewRows: jest.fn(), getActivity: jest.fn(), saveActivity: jest.fn(), deleteActivity: jest.fn() },
}))
jest.mock('../../data/trails', () => ({ trailsRepository: { listOverviewRows: jest.fn(async () => []), getTrail: jest.fn(), deleteTrail: jest.fn() } }))

import { nextFrame } from '../../async/nextFrame'
import { activitiesRepository, type Activity, type NewActivityInput } from '../../data/activities'
import { trailsRepository } from '../../data/trails'
import { routeDisplay, trailAhead } from '../../elevation'
import { logEvent } from '../../log'
import type { Sport } from '../../sport/sport'
import { useActivitiesStore } from '../../store/activitiesStore'
import { useTrailsStore } from '../../store/trailsStore'
import { formatTrailAhead } from '../../trails/format'
import { selectCurve, useCurveStore } from '../curveStore'
import { movingTimes } from '../personalCurve'
import { overviewRow, saved, savedTrail, toblerFlatKmh } from './support/savedActivities'
import { toblerSeconds, walk } from './support/walks'

const repo = jest.mocked(activitiesRepository)
const getTrail = jest.mocked(trailsRepository.getTrail)
const frame = jest.mocked(nextFrame)
const logged = (level: string) => jest.mocked(logEvent).mock.calls.filter((call) => call[0] === level)

const saveHistory = (activities: Activity[]) => {
  repo.listOverviewRows.mockImplementation(async () => activities.map(overviewRow))
  repo.getActivity.mockImplementation(async (id) => activities.find((a) => a.id === id) ?? null)
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const curve = (sport: Sport) => selectCurve(sport)(useCurveStore.getState())
// The time ratio to Tobler's the sport's curve gives on the flat.
const factor = (sport: Sport) => {
  const held = curve(sport)
  return held && held.formulaFactor * held.multipliers.flat
}
// The speed on the flat a factor means.
const flatKmh = (f: number | null) => (f === null ? null : toblerFlatKmh / f)

// What the card says is left of a flat trail of 25 km.
const flatTrail = routeDisplay('trail', [walk([{ meters: 25000 }])], 0)!
const endLine = (sport: Sport) => formatTrailAhead(trailAhead(flatTrail, 0, movingTimes(curve(sport), 1)))[0].text

const changeActivities = () => useActivitiesStore.setState((s) => ({ version: s.version + 1 }))

// What a screen does: it shows a sport's times until it goes.
let shown: (() => void)[] = []
const show = (sport: Sport) => {
  const hide = useCurveStore.getState().watch(sport)
  shown.push(hide)
  return () => {
    shown = shown.filter((other) => other !== hide)
    hide()
  }
}

// Saved hikes walked at 1.5 times Tobler's time and runs at 0.6.
const history = [saved(1, 1.5, 'hike'), saved(2, 0.6, 'run')]

beforeEach(() => {
  jest.clearAllMocks()
  frame.mockImplementation(async () => {})
  saveHistory(history)
  getTrail.mockResolvedValue(null)
  // A version no earlier test read at: every sport is to be read again.
  changeActivities()
  useCurveStore.setState({ curves: {} })
})

afterEach(async () => {
  shown.forEach((hide) => hide())
  shown = []
  await settle()
})

describe('reading a curve', () => {
  it('is read with no recording in progress, from the activities of the sport alone', async () => {
    show('hike')
    show('run')
    await settle()
    expect(factor('hike')).toBeCloseTo(1.5, 3)
    expect(factor('run')).toBeCloseTo(0.6, 3)
  })

  it.each([
    ['walk', 5],
    ['hike', 5],
    ['trail-run', 8.5],
    ['run', 10],
  ] as const)('with no saved %s, gives %f km/h on the flat', async (sport, kmh) => {
    saveHistory([])
    show(sport)
    await settle()
    expect(flatKmh(factor(sport))).toBeCloseTo(kmh, 1)
  })

  it("gives the sport's formula alone until the first read resolves", () => {
    show('run')
    expect(flatKmh(factor('run'))).toBeCloseTo(10, 6)
  })

  it('is read once, then kept: asking again reads nothing', async () => {
    show('hike')()
    show('hike')
    await settle()
    show('hike')
    await settle()
    expect(repo.listOverviewRows).toHaveBeenCalledTimes(1)
    expect(factor('hike')).toBeCloseTo(1.5, 3)
  })

  it('reads the outings one at a time with a frame between two', async () => {
    const activities = [saved(1, 1.5), saved(2, 1.5), saved(3, 1.5)]
    saveHistory(activities)
    const steps: string[] = []
    repo.getActivity.mockImplementation(async (id) => {
      steps.push(`read ${id}`)
      await Promise.resolve()
      steps.push(`got ${id}`)
      return activities.find((a) => a.id === id) ?? null
    })
    frame.mockImplementation(async () => {
      steps.push('frame')
    })
    show('hike')
    await settle()
    expect(steps).toEqual(['read 3', 'got 3', 'frame', 'read 2', 'got 2', 'frame', 'read 1', 'got 1'])
  })
})

describe('the times read from a curve', () => {
  // At 25 km/h on the flat.
  const ride = (id: number) => saved(id, toblerFlatKmh / 25, 'ride')

  it.each([
    [1, 'Trail end in ~1 h 00 (25.0 km)'],
    [2, 'Trail end in ~1 h 00 (25.0 km)'],
    [3, 'Trail end in 1 h 00 (25.0 km)'],
  ])("with %i saved rides at 25 km/h, a ride's are at that speed", async (rides, line) => {
    saveHistory([...history, ...Array.from({ length: rides }, (_, i) => ride(i + 10))])
    show('ride')
    await settle()
    expect(endLine('ride')).toBe(line)
  })

  it('are none for a ride with no qualifying ride, whatever the other outings', async () => {
    const blind = { segments: ride(10).geometry.segments.map((points) => points.map((p) => ({ ...p, ele: null }))) }
    saveHistory([...history, { ...ride(10), geometry: blind }])
    show('ride')
    await settle()
    expect(repo.getActivity).toHaveBeenCalledWith(10)
    expect(endLine('ride')).toBe('Trail end in 25.0 km')
  })

  it("are gone once a ride's only outing is deleted", async () => {
    saveHistory([ride(10)])
    show('ride')
    await settle()
    expect(endLine('ride')).toBe('Trail end in ~1 h 00 (25.0 km)')
    saveHistory([])
    await useActivitiesStore.getState().removeActivity(10)
    await settle()
    expect(endLine('ride')).toBe('Trail end in 25.0 km')
  })

  it.each([
    ['while the first read is on its way', () => new Promise<never>(() => {})],
    ['after the first read failed', () => Promise.reject(new TypeError('database is locked'))],
  ])("%s, are the sport's formula, rough, and none for a ride", async (_, read) => {
    repo.listOverviewRows.mockImplementation(read)
    show('run')
    show('ride')
    await settle()
    expect(endLine('run')).toBe('Trail end in ~2 h 30 (25.0 km)')
    expect(endLine('ride')).toBe('Trail end in 25.0 km')
  })
})

describe('the outings read', () => {
  const DAY = 24 * 3600 * 1000
  const aged = (id: number, daysAgo: number, factor = 1.5): Activity => ({ ...saved(id, factor), startedAt: Date.now() - daysAgo * DAY })
  const readIds = () => repo.getActivity.mock.calls.map(([id]) => id)

  it('are those of the last 6 months, and no older one with 5 inside', async () => {
    saveHistory([1, 2, 3, 4, 5].map((id) => aged(id, id * 30)).concat(aged(6, 200)))
    show('hike')
    await settle()
    expect(readIds()).toEqual([1, 2, 3, 4, 5])
  })

  it('are at most the 20 most recent', async () => {
    saveHistory(Array.from({ length: 25 }, (_, i) => aged(i + 1, i + 1)))
    show('hike')
    await settle()
    expect(readIds()).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
  })

  it('are the 5 most recent whatever their age, with fewer than 5 inside', async () => {
    saveHistory([1, 2, 3, 4, 5, 6].map((id) => aged(id, id * 150)))
    show('hike')
    await settle()
    expect(readIds()).toEqual([1, 2, 3, 4, 5])
  })
})

describe('the line each read logs', () => {
  it('says what the curve was learned from, with no name, date or coordinate', async () => {
    saveHistory([saved(1, 0.6, 'run'), saved(2, 0.5, 'run'), saved(3, 0.7, 'run'), saved(4, 0.8, 'run')])
    show('run')
    await settle()
    // 0.55 of Tobler's time, whose formula for a run is 10 km/h on the flat.
    const whole = expect.closeTo(1.09, 5)
    expect(logged('info')).toEqual([
      ['info', 'recording', 'personal curve read', {
        sport: 'run',
        qualified: 4,
        counted: 2,
        wholeFactor: whole,
        multipliers: { steepDown: whole, gentleDown: whole, flat: whole, gentleUp: whole, steepUp: whole },
        ms: expect.any(Number),
      }],
    ])
  })

  it('is written for a sport with no outing too, and not when nothing is read', async () => {
    saveHistory([])
    show('hike')
    show('hike')
    show('ride')
    await settle()
    expect(logged('info')).toEqual([
      ['info', 'recording', 'personal curve read', expect.objectContaining({ sport: 'hike', qualified: 0, counted: 0, wholeFactor: 1 })],
      ['info', 'recording', 'personal curve read', expect.objectContaining({ sport: 'ride', qualified: 0, counted: 0, wholeFactor: 1 })],
    ])
  })
})

describe('following the activities', () => {
  // Saved over the history, the faster of the two hikes counts.
  const faster = [saved(1, 1.5), saved(3, 0.9)]

  it.each([
    ['a save', () => useActivitiesStore.getState().saveActivity(7, {} as NewActivityInput)],
    ['a delete', () => useActivitiesStore.getState().removeActivity(2)],
    ["a trail's delete", () => useTrailsStore.getState().removeTrail(4)],
  ])('%s reads the curve on screen again at once', async (_, change) => {
    show('hike')
    await settle()
    saveHistory(faster)
    await change()
    await settle()
    expect(factor('hike')).toBeCloseTo(0.9, 3)
  })

  it('a curve off screen is read again when next asked, and the one held stays in use until then', async () => {
    show('hike')()
    await settle()
    saveHistory(faster)
    await useActivitiesStore.getState().removeActivity(2)
    repo.listOverviewRows.mockClear()
    await settle()
    expect(repo.listOverviewRows).not.toHaveBeenCalled()
    expect(factor('hike')).toBeCloseTo(1.5, 3)

    show('hike')
    expect(factor('hike')).toBeCloseTo(1.5, 3)
    await settle()
    expect(factor('hike')).toBeCloseTo(0.9, 3)
  })

  it('a curve shown twice is still on screen once one of the two has gone', async () => {
    show('hike')
    show('hike')()
    await settle()
    saveHistory(faster)
    await useActivitiesStore.getState().removeActivity(2)
    await settle()
    expect(factor('hike')).toBeCloseTo(0.9, 3)
  })

  it('a list reload that changes no activity reads nothing again', async () => {
    show('hike')
    await settle()
    repo.getActivity.mockClear()
    await useActivitiesStore.getState().loadActivities()
    await settle()
    expect(repo.getActivity).not.toHaveBeenCalled()
  })
})

describe('an outing linked to a trail', () => {
  // 3 km recorded as flat, along a trail that climbs: on the trail, its time is the formula's.
  const grade = 0.1
  const climbed = toblerSeconds(1, grade) / toblerSeconds(1, 0)
  const linked = (id: number, trailId = 4): Activity => ({ ...saved(id, climbed), linkedTrailId: trailId })
  const climb = savedTrail(4, [walk([{ meters: 3000, grade }])])

  it("is measured on the trail's altitudes", async () => {
    saveHistory([linked(1)])
    getTrail.mockResolvedValue(climb)
    show('hike')
    await settle()
    expect(getTrail).toHaveBeenCalledWith(4)
    expect(curve('hike')?.wholeFactor).toBeCloseTo(1, 2)
  })

  it('is measured on its recorded altitude when the trail is gone or has no profile', async () => {
    saveHistory([linked(1)])
    show('hike')()
    await settle()
    expect(curve('hike')?.wholeFactor).toBeCloseTo(climbed, 2)

    getTrail.mockResolvedValue(savedTrail(4, [walk([{ meters: 3000 }]).map((p) => ({ ...p, ele: null }))]))
    changeActivities()
    show('hike')
    await settle()
    expect(getTrail).toHaveBeenCalledTimes(2)
    expect(curve('hike')?.wholeFactor).toBeCloseTo(climbed, 2)
  })

  it("is measured on its recorded altitude from the trail's delete on", async () => {
    saveHistory([linked(1)])
    getTrail.mockResolvedValue(climb)
    show('hike')
    await settle()
    expect(curve('hike')?.wholeFactor).toBeCloseTo(1, 2)

    jest.mocked(trailsRepository.deleteTrail).mockImplementationOnce(async () => {
      saveHistory([{ ...linked(1), linkedTrailId: null }])
      getTrail.mockResolvedValue(null)
    })
    await useTrailsStore.getState().removeTrail(4)
    await settle()
    expect(curve('hike')?.wholeFactor).toBeCloseTo(climbed, 2)
  })

  it("shares its trail with the other outings of the read, which each have their own", async () => {
    saveHistory([linked(1), linked(2), { ...saved(3, climbed), linkedTrailId: 5 }, saved(4, 1.1)])
    getTrail.mockImplementation(async (id) => (id === 4 ? climb : null))
    show('hike')
    await settle()
    expect(getTrail.mock.calls).toEqual([[5], [4]])
    // The faster half of the four: the two on the climb.
    expect(curve('hike')).toMatchObject({ qualified: 4, counted: 2, wholeFactor: expect.closeTo(1, 2) })
  })
})

describe('late reads', () => {
  // Each read of the list waits to be answered with the activities saved at that moment.
  const holdReads = () => {
    const answers: ((activities: Activity[]) => void)[] = []
    repo.listOverviewRows.mockImplementation(
      () => new Promise((resolve) => answers.push((activities) => resolve(activities.map(overviewRow)))),
    )
    return answers
  }
  it('a read overtaken by a later one is dropped', async () => {
    const all = [saved(1, 1.5), saved(3, 0.9)]
    saveHistory(all)
    const answers = holdReads()
    show('hike')
    changeActivities()
    answers[1]([all[1]])
    await settle()
    answers[0](all)
    await settle()
    expect(factor('hike')).toBeCloseTo(0.9, 3)
  })

  it('a read overtaken midway reads no further outing, and logs no line', async () => {
    const all = [saved(1, 1.5), saved(2, 1.4), saved(3, 1.3)]
    saveHistory(all)
    const held: (() => void)[] = []
    repo.getActivity.mockImplementation(
      (id) => new Promise((resolve) => held.push(() => resolve(all.find((a) => a.id === id) ?? null))),
    )
    show('hike')
    await settle()
    saveHistory([all[0]])
    changeActivities()
    await settle()
    held.forEach((answer) => answer())
    await settle()
    expect(repo.getActivity.mock.calls.map(([id]) => id)).toEqual([3, 1])
    expect(factor('hike')).toBeCloseTo(1.5, 3)
    expect(logged('info')).toHaveLength(1)
  })

  it("a sport's late read is kept for its own sport and never shows for another", async () => {
    const answers = holdReads()
    show('hike')()
    show('run')
    answers[1](history)
    await settle()
    answers[0](history)
    await settle()
    expect(factor('run')).toBeCloseTo(0.6, 3)
    expect(factor('hike')).toBeCloseTo(1.5, 3)
  })

  it('an overtaken read that fails leaves the later one standing: asking again reads nothing', async () => {
    let failFirst!: () => void
    repo.listOverviewRows.mockImplementationOnce(() => new Promise((_, reject) => {
      failFirst = () => reject(new TypeError('database is locked'))
    }))
    show('hike')
    changeActivities()
    await settle()
    failFirst()
    await settle()
    repo.listOverviewRows.mockClear()
    show('hike')
    await settle()
    expect(repo.listOverviewRows).not.toHaveBeenCalled()
    expect(factor('hike')).toBeCloseTo(1.5, 3)
  })

  it('a read begun before a change and landing after it, off screen, is read again when next asked', async () => {
    const answers = holdReads()
    show('hike')()
    changeActivities()
    answers[0](history)
    await settle()
    show('hike')
    expect(answers).toHaveLength(2)
  })
})

describe('a failed read', () => {
  const failed = ['warn', 'recording', 'personal curve read failed', { errorClass: 'TypeError' }]
  const failReads = () => repo.listOverviewRows.mockRejectedValue(new TypeError('database is locked'))

  it("gives the sport's formula alone and logs a warning, and the next ask tries again", async () => {
    failReads()
    show('run')()
    await settle()
    expect(flatKmh(factor('run'))).toBeCloseTo(10, 6)
    expect(logged('warn')).toEqual([failed])

    saveHistory(history)
    show('run')
    await settle()
    expect(factor('run')).toBeCloseTo(0.6, 3)
  })

  it('keeps the curve held when it is a later one, and logs the same line', async () => {
    show('run')()
    await settle()
    failReads()
    changeActivities()
    show('run')()
    await settle()
    expect(factor('run')).toBeCloseTo(0.6, 3)
    expect(logged('warn')).toEqual([failed])

    saveHistory([saved(2, 0.7, 'run')])
    show('run')
    await settle()
    expect(factor('run')).toBeCloseTo(0.7, 3)
  })

  it('logs the same line when one outing cannot be read', async () => {
    repo.getActivity.mockRejectedValue(new TypeError('45.123,6.456'))
    show('run')
    await settle()
    expect(flatKmh(factor('run'))).toBeCloseTo(10, 6)
    expect(logged('warn')).toEqual([failed])
  })
})
