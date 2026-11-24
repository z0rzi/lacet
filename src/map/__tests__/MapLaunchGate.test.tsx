jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../provider', () => ({ useMapCapabilities: () => ({ minZoom: 0, maxZoom: 22 }) }))

import { Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { logEvent } from '../../log'
import { useMapStore } from '../../store/mapStore'
import { MapLaunchGate } from '../MapLaunchGate'

const FIRST = { center: [6.86, 45.92] as [number, number], zoom: 14, pitch: 45, heading: 30 }
const LATER = { center: [7.1, 46.0] as [number, number], zoom: 12, pitch: 0, heading: 90 }

let mounted: ReactTestRenderer[] = []

function mountGate(): ReactTestRenderer {
  let root: ReactTestRenderer | undefined
  act(() => {
    root = create(
      <MapLaunchGate>
        <Text>map</Text>
      </MapLaunchGate>,
    )
  })
  mounted.push(root!)
  return root!
}

function unmountAll() {
  act(() => mounted.forEach((root) => root.unmount()))
  mounted = []
}

function launchCameraEntries(): unknown[] {
  return (logEvent as jest.Mock).mock.calls.filter(([, , message]) => message === 'launch camera').map(([, , , detail]) => detail)
}

describe('MapLaunchGate', () => {
  beforeAll(async () => {
    await useMapStore.persist.rehydrate()
  })
  beforeEach(() => {
    ;(logEvent as jest.Mock).mockClear()
    useMapStore.setState({ followMode: 'off', lastCamera: FIRST, launchMount: null, startingCamera: null, hydrationError: null })
  })
  afterEach(() => {
    unmountAll()
    jest.restoreAllMocks()
  })

  test('a mount decides the launch camera before showing the app', () => {
    const root = mountGate()
    expect(launchCameraEntries()).toEqual([{ kind: 'restore', mode: null, from: true }])
    expect(useMapStore.getState().startingCamera).toEqual(FIRST)
    expect(root.root.findByType(Text).props.children).toBe('map')
  })

  test('a mount on a live runtime decides again from the camera the session left, free', () => {
    mountGate()
    unmountAll()
    useMapStore.setState({ lastCamera: LATER })
    mountGate()
    expect(launchCameraEntries()).toHaveLength(2)
    expect(useMapStore.getState().startingCamera).toEqual(LATER)
    expect(useMapStore.getState().followMode).toBe('off')
    expect(useMapStore.getState().cameraHeading).toBe(90)
  })

  test('a mount on a live runtime decides again from the camera the session left, following', () => {
    mountGate()
    unmountAll()
    useMapStore.setState({ followMode: 'positionAndBearing', lastCamera: LATER })
    mountGate()
    expect(launchCameraEntries()[1]).toEqual({ kind: 'follow', mode: 'positionAndBearing', from: true })
    expect(useMapStore.getState().startingCamera).toEqual(LATER)
    expect(useMapStore.getState().followMode).toBe('positionAndBearing')
  })

  test('a mount on a live runtime whose first launch fell back decides from the camera the session left', () => {
    jest.spyOn(useMapStore.persist, 'hasHydrated').mockReturnValue(false)
    useMapStore.setState({ hydrationError: 'SyntaxError' })
    mountGate()
    unmountAll()
    useMapStore.setState({ followMode: 'off', lastCamera: LATER })
    mountGate()
    expect(launchCameraEntries()).toEqual([
      { kind: 'follow', mode: 'position', from: false },
      { kind: 'restore', mode: null, from: true },
    ])
    expect(useMapStore.getState().startingCamera).toEqual(LATER)
  })

  test('a mount on a live runtime decides once while the old tree is still mounted, and the old one does not decide again', () => {
    mountGate()
    useMapStore.setState({ lastCamera: LATER })
    mountGate()
    expect(launchCameraEntries()).toHaveLength(2)
    expect(useMapStore.getState().startingCamera).toEqual(LATER)
  })
})
