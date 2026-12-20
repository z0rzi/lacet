jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), ...jest.requireActual('../../log/decimals'), logEvent: jest.fn() }))
jest.mock('../../data/activities', () => ({
  activitiesRepository: { listOverviewRows: jest.fn(), getActivity: jest.fn() },
}))
jest.mock('../../data/trails', () => ({ trailsRepository: { getTrail: jest.fn() } }))

import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { activitiesRepository } from '../../data/activities'
import type { Sport } from '../../sport/sport'
import { useActivitiesStore } from '../../store/activitiesStore'
import { useCurveStore } from '../curveStore'
import { startingCurve, type PersonalCurve } from '../personalCurve'
import { useCurves } from '../useCurves'
import { overviewRow, saved, toblerFlatKmh } from './support/savedActivities'

const repo = jest.mocked(activitiesRepository)
const list = repo.listOverviewRows
const run = saved(2, 0.6, 'run')

const NO_COMPANY: string[] = []

function Probe(_props: { curve: PersonalCurve | null }) {
  return null
}

function Holder({ sport }: { sport: Sport }) {
  return <Probe curve={useCurves(sport, NO_COMPANY, true).curve} />
}

let root: ReactTestRenderer
const curve = (): PersonalCurve | null => root.root.findByType(Probe).props.curve
const learned = { ...startingCurve('hike')!, wholeFactor: 1.5, qualified: 1, counted: 1 }
const changeActivities = () => act(() => useActivitiesStore.setState((s) => ({ version: s.version + 1 })))

beforeEach(() => {
  // Each read waits unless a test answers it.
  list.mockImplementation(() => new Promise(() => {}))
  repo.getActivity.mockResolvedValue(run)
  // A version no earlier test read at: every sport is to be read again.
  changeActivities()
  useCurveStore.setState({ curves: { hike: learned } })
  act(() => {
    root = create(<Holder sport="hike" />)
  })
  list.mockClear()
})

afterEach(() => act(() => root.unmount()))

test('a change of sport gives the new sport its own curve, never the one before', () => {
  expect(curve()).toBe(learned)
  act(() => root.update(<Holder sport="run" />))
  expect(toblerFlatKmh / curve()!.formulaFactor).toBeCloseTo(10, 6)
  expect(curve()!.qualified).toBe(0)
})

test("a change of sport reads the new sport's outings", async () => {
  list.mockResolvedValue([overviewRow(run)])
  await act(async () => root.update(<Holder sport="run" />))
  expect(curve()!.formulaFactor * curve()!.wholeFactor).toBeCloseTo(0.6, 3)
})

test("a change of sport leaves only the new sport's curve on screen", () => {
  act(() => root.update(<Holder sport="run" />))
  list.mockClear()
  changeActivities()
  expect(list).toHaveBeenCalledTimes(1)
})

test('once unmounted, its curve is off screen', () => {
  act(() => root.unmount())
  changeActivities()
  expect(list).not.toHaveBeenCalled()
})
