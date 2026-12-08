const mockLeaving: (() => void)[] = []
jest.mock('../appActivity', () => ({
  onAppLeavesForeground: (listener: () => void) => {
    mockLeaving.push(listener)
    return () => mockLeaving.splice(mockLeaving.indexOf(listener), 1)
  },
}))

import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { useStartCountdown } from '../useStartCountdown'

type Countdown = ReturnType<typeof useStartCountdown>
const onDue = jest.fn()

function Probe(_props: { countdown: Countdown }) {
  return null
}

function Holder() {
  return <Probe countdown={useStartCountdown(onDue)} />
}

let root: ReactTestRenderer
const current = (): Countdown => root.root.findByType(Probe).props.countdown

beforeEach(() => {
  jest.useFakeTimers()
  onDue.mockClear()
  mockLeaving.length = 0
  act(() => {
    root = create(<Holder />)
  })
})

afterEach(() => {
  act(() => root.unmount())
  jest.useRealTimers()
})

const wait = (ms: number) => act(() => jest.advanceTimersByTime(ms))

test('it does not count before the sheet is presented', () => {
  wait(10000)
  expect(current().progress).toBe(0)
  expect(onDue).not.toHaveBeenCalled()
})

test('presented, it fills over 4 s and starts once, at the end', () => {
  act(() => current().begin())
  wait(2000)
  expect(current().progress).toBeCloseTo(0.5, 1)
  wait(1800)
  expect(onDue).not.toHaveBeenCalled()
  wait(300)
  expect(onDue).toHaveBeenCalledTimes(1)
  expect(current().progress).toBe(1)
  wait(10000)
  expect(onDue).toHaveBeenCalledTimes(1)
})

test('a touched sport empties it for good', () => {
  act(() => current().begin())
  wait(3000)
  act(() => current().touch())
  expect(current().progress).toBe(0)
  wait(10000)
  expect(current().progress).toBe(0)
  expect(onDue).not.toHaveBeenCalled()
})

test('closing the sheet cancels it', () => {
  act(() => current().begin())
  wait(2000)
  act(() => current().cancel())
  wait(10000)
  expect(current().progress).toBe(0)
  expect(onDue).not.toHaveBeenCalled()
})

test('the app leaving the foreground cancels it', () => {
  act(() => current().begin())
  wait(2000)
  act(() => mockLeaving.forEach((leave) => leave()))
  wait(10000)
  expect(current().progress).toBe(0)
  expect(onDue).not.toHaveBeenCalled()
})

test('presented again, it counts from the start', () => {
  act(() => current().begin())
  wait(3000)
  act(() => current().touch())
  act(() => current().cancel())
  act(() => current().begin())
  wait(1000)
  expect(current().progress).toBeCloseTo(0.25, 1)
  wait(3100)
  expect(onDue).toHaveBeenCalledTimes(1)
})

test('it stops listening to the app once it no longer counts', () => {
  act(() => current().begin())
  expect(mockLeaving).toHaveLength(1)
  act(() => current().touch())
  expect(mockLeaving).toHaveLength(0)
})
