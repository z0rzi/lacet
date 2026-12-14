jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), ...jest.requireActual('../../log/decimals'), logEvent: jest.fn() }))
jest.mock('../../data/activities', () => ({
  // No saved outing is ever read: each sport keeps the curve a test gives it.
  activitiesRepository: { listOverviewRows: jest.fn(() => new Promise(() => {})), getActivity: jest.fn() },
}))
jest.mock('../../data/trails', () => ({ trailsRepository: { getTrail: jest.fn() } }))

import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import type { LiveTrackPoint } from '../../data/activities/types'
import { buildElevationProfile, perBand, type ElevationProfile } from '../../elevation'
import { walk } from '../../movingTime/__tests__/support/walks'
import { useCurveStore } from '../../movingTime/curveStore'
import { startingCurve } from '../../movingTime/personalCurve'
import type { Sport } from '../../sport/sport'
import { useRecordingStore } from '../recordingStore'
import { useCurveAndForm } from '../useCurveAndForm'

type CurveAndForm = ReturnType<typeof useCurveAndForm>

function Probe(_props: { read: CurveAndForm }) {
  return null
}

// A flat trail far from where the recording is.
const elsewhere = buildElevationProfile([walk([{ meters: 3000 }], { meters: 50000 })])!

function Holder({ sport, trail = elsewhere, shown = true }: { sport: Sport; trail?: ElevationProfile; shown?: boolean }) {
  return <Probe read={useCurveAndForm(sport, trail, shown)} />
}

const learned = (factor: number) => ({ ...startingCurve('hike')!, multipliers: perBand(() => factor), wholeFactor: factor, qualified: 1, counted: 1 })
const curves = { hike: learned(1), run: learned(0.5) }

let root: ReactTestRenderer
const current = (): CurveAndForm => root.root.findByType(Probe).props.read
const record = (points: ReturnType<typeof walk>) => act(() => useRecordingStore.getState().appendLivePoints(0, points))

beforeEach(() => {
  useRecordingStore.getState().reset()
  useCurveStore.setState({ curves })
  act(() => {
    root = create(<Holder sport="hike" />)
  })
})

afterEach(() => act(() => root.unmount()))

test('the Form follows the recording', () => {
  expect(current()).toEqual({ curve: curves.hike, form: 1 })
  record(walk([{ meters: 3000, factor: 0.8 }]))
  expect(current().form).toBeCloseTo(0.8, 2)
})

test("a change of sport measures the Form of the whole recording against the new sport's curve", () => {
  record(walk([{ meters: 3000, factor: 0.8 }]))
  act(() => root.update(<Holder sport="run" />))
  expect(current().curve).toBe(curves.run)
  expect(current().form).toBeCloseTo(1.6, 2)
})

test('a sport with no curve has none to bend', () => {
  record(walk([{ meters: 3000, factor: 0.8 }]))
  act(() => root.update(<Holder sport="ride" />))
  expect(current()).toEqual({ curve: null, form: 1 })
})

describe('along the trail followed', () => {
  const ground = walk([{ meters: 4000, grade: 0.1 }])
  const climb = buildElevationProfile([ground])!
  // The trail's climb at 0.8 times the formula's time, recorded with no altitude.
  const blind: LiveTrackPoint[] = walk([{ meters: 4000, grade: 0.1, factor: 0.8 }]).map((p) => ({ ...p, ele: null, segment: 0 }))

  test("the Form is measured on the trail's altitudes, batch after batch", () => {
    act(() => root.update(<Holder sport="hike" trail={climb} />))
    record(blind.slice(0, 150))
    expect(current().form).toBeLessThan(1)
    record(blind.slice(150))
    expect(current().form).toBeCloseTo(0.8, 2)
  })

  test('another trail measures it again from the start', () => {
    act(() => root.update(<Holder sport="hike" trail={climb} />))
    record(blind)
    act(() => root.update(<Holder sport="hike" trail={elsewhere} />))
    expect(current().form).toBe(1)
  })

  // The same points, the second of them counting how often it is read.
  const watched = () => {
    const { lat } = blind[1]
    const reads = { count: 0 }
    const point = Object.defineProperty({ ...blind[1] }, 'lat', { get: () => { reads.count++; return lat } })
    return { points: [blind[0], point, ...blind.slice(2)], reads }
  }

  test('a new batch is matched without matching the earlier points again', () => {
    const { points, reads } = watched()
    act(() => root.update(<Holder sport="hike" trail={climb} />))
    act(() => useRecordingStore.setState({ livePoints: points.slice(0, 200) }))
    const matching = reads.count
    reads.count = 0
    act(() => useRecordingStore.setState({ livePoints: points }))
    // Grouping the points by Segment reads each once.
    expect(reads.count).toBe(1)
    expect(matching).toBeGreaterThan(1)
  })

  test('while not shown, the recording is neither matched nor measured, and the Form is the last one shown', () => {
    act(() => root.update(<Holder sport="hike" trail={climb} />))
    record(blind.slice(0, 150))
    const last = current()
    act(() => root.update(<Holder sport="hike" trail={climb} shown={false} />))
    const { points, reads } = watched()
    act(() => useRecordingStore.setState({ livePoints: points }))
    expect(reads.count).toBe(0)
    expect(last.form).toBeLessThan(1)
    expect(current()).toEqual(last)
  })

  test('shown again, the Form is measured on the whole recording, its earlier matches kept', () => {
    const { points, reads } = watched()
    act(() => root.update(<Holder sport="hike" trail={climb} />))
    act(() => useRecordingStore.setState({ livePoints: points.slice(0, 150) }))
    act(() => root.update(<Holder sport="hike" trail={climb} shown={false} />))
    act(() => useRecordingStore.setState({ livePoints: points }))
    reads.count = 0
    act(() => root.update(<Holder sport="hike" trail={climb} />))
    expect(current().form).toBeCloseTo(0.8, 2)
    // Grouping the points by Segment reads each once.
    expect(reads.count).toBe(1)
  })

  test('first shown well into the recording, the Form is measured on all of it', () => {
    act(() => root.update(<Holder sport="hike" trail={climb} shown={false} />))
    record(blind)
    expect(current().form).toBe(1)
    act(() => root.update(<Holder sport="hike" trail={climb} />))
    expect(current().form).toBeCloseTo(0.8, 2)
  })
})
