// A modal sheet as the phone has it: its content mounts when it is presented and goes when it closes,
// however it was closed, and its input is told from a screen's.
jest.mock('@gorhom/bottom-sheet', () => {
  const { Component, createElement } = jest.requireActual('react')
  const { TextInput } = jest.requireActual('react-native')
  class BottomSheetModal extends Component {
    state = { presented: false }
    present() {
      this.setState({ presented: true })
    }
    dismiss() {
      if (!this.state.presented) return
      this.setState({ presented: false })
      this.props.onDismiss?.()
    }
    render() {
      return this.state.presented ? this.props.children : null
    }
  }
  const BottomSheetTextInput = (props: object) => createElement(TextInput, props)
  return { ...jest.requireActual('@gorhom/bottom-sheet/mock'), BottomSheetModal, BottomSheetTextInput }
})
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default)
jest.mock('react-native-keyboard-controller', () => ({ KeyboardAwareScrollView: jest.requireActual('react-native').View }))
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }))
jest.mock('../../location', () => ({
  hasBackgroundAccess: jest.fn(async () => true),
  hasForegroundAccess: jest.fn(async () => true),
  isLocationAvailable: jest.fn(async () => true),
  promptToEnableLocation: jest.fn(async () => true),
  requestBackgroundAccess: jest.fn(async () => true),
  requestForegroundAccess: jest.fn(async () => true),
  startBackgroundTracking: jest.fn(async () => {}),
  stopBackgroundTracking: jest.fn(async () => false),
}))
jest.mock('../appActivity', () => ({
  isAppActive: () => true,
  whenAppActive: async () => {},
  onAppLeavesForeground: () => () => {},
}))
jest.mock('../notificationAccess', () => ({ ensureTrackingNotificationAccess: jest.fn(async () => {}) }))
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/namedLinks', () => ({ namesRepository: () => ({ list: jest.fn(async () => []) }) }))
jest.mock('../../data/trails', () => ({ trailsRepository: {} }))
jest.mock('../../data/activities', () => ({ activitiesRepository: { getActiveSession: jest.fn(), startSession: jest.fn(), markSport: jest.fn(), markCompany: jest.fn() } }))
jest.mock('../../components/toast', () => ({ showToast: jest.fn() }))

import { BottomSheetModal, BottomSheetTextInput } from '@gorhom/bottom-sheet'
import { Alert, Pressable } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { selectedChips } from '../../components/__tests__/support/chips'
import { FormField } from '../../components/form'
import { showToast } from '../../components/toast'
import { activitiesRepository, type RecordingSession } from '../../data/activities'
import * as locationPort from '../../location'
import { known, namesField } from '../../namedChoices/__tests__/support/namesField'
import { usePreferencesStore } from '../../settings/preferencesStore'
import { useMapStore } from '../../store/mapStore'
import { NAMES_STORES } from '../../store/namesStore'
import { useRecordingStore } from '../recordingStore'
import { SportSheet } from '../SportSheet'
import { useEditSheet } from '../useEditSheet'
import { useStartSheet } from '../useStartSheet'

const repo = jest.mocked(activitiesRepository)
const port = jest.mocked(locationPort)
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})

const { chipLabels, selectedNames, tapChip, newNameBox, typeAndEnter } = namesField('Who is coming', 'companion')

let root: ReactTestRenderer
let row: RecordingSession | null

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  row = null
  repo.getActiveSession.mockImplementation(async () => row)
  repo.startSession.mockImplementation(async (startedAt, sport, company) => {
    row = { id: 42, startedAt, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: startedAt, sport, company }
    return 42
  })
  repo.markSport.mockImplementation(async (_id, sport) => {
    row = row && { ...row, sport }
  })
  repo.markCompany.mockImplementation(async (_id, company) => {
    row = row && { ...row, company }
  })
  useRecordingStore.setState({ session: null, livePoints: [], stream: { kind: 'stopped' }, locationAvailable: null })
  useMapStore.setState({ selection: null, pendingFit: null })
  usePreferencesStore.setState({ featureSwitches: {}, lastSport: 'hike' })
  NAMES_STORES.companions.setState({ names: [known(1, 'Ana', 3, 10), known(2, 'Anouk', 20), known(3, 'Ben', 1)] })
})

afterEach(() => {
  act(() => root.unmount())
  jest.useRealTimers()
})

const presented = () => root.root.findByType(BottomSheetModal).children.length > 0

const press = (label: string) =>
  act(async () => {
    root.root.find((node) => node.props.accessibilityLabel === label && node.props.onPress !== undefined).props.onPress()
  })

const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms))

// Longer than the start sheet's countdown.
const PAST_COUNTDOWN_MS = 10_000

const session = () => useRecordingStore.getState().session

describe('the start sheet', () => {
  // ▶ and the sheet it presents, as the record button holds them.
  function StartHolder() {
    const { onPlay, sheet } = useStartSheet()
    return (
      <>
        <Pressable accessibilityLabel="Start recording" onPress={onPlay} />
        <SportSheet {...sheet} />
      </>
    )
  }

  beforeEach(() => {
    act(() => {
      root = create(<StartHolder />)
    })
  })

  const present = () => press('Start recording')

  // A swipe down, a tap on the backdrop, or back.
  const close = () =>
    act(() => {
      root.root.findByType(BottomSheetModal).instance.dismiss()
    })

  // Every control of the sheet, top to bottom.
  const controls = () =>
    root.root
      .findByType(BottomSheetModal)
      .findAll((node) => typeof node.type !== 'string' && node.props.accessibilityLabel !== undefined && node.props.onPress !== undefined, { deep: false })
      .map((node) => node.props.accessibilityLabel)

  test('it asks who is coming under the sports, the usual company first, none selected', async () => {
    await present()
    expect(root.root.findAllByType(FormField).map((field) => field.props.label)).toEqual(['Who is coming'])
    expect(controls()).toEqual([
      'Sport Walk', 'Sport Hike', 'Sport Run', 'Sport Trail run', 'Sport Ride',
      'Who is coming Ben', 'Who is coming Ana', 'Who is coming Anouk', 'Add a companion',
      'Start now',
    ])
    expect(selectedNames(root)).toEqual([])
  })

  test('a chip offers no rename', async () => {
    await present()
    const ana = root.root.find((node) => typeof node.type !== 'string' && node.props.accessibilityLabel === 'Who is coming Ana' && node.props.accessibilityState !== undefined && node.props.style !== undefined)
    expect(ana.props.onLongPress).toBeUndefined()
    expect(ana.props.accessibilityActions).toBeUndefined()
  })

  test('with People off it asks the sport alone', async () => {
    act(() => {
      usePreferencesStore.setState({ featureSwitches: { people: false } })
    })
    await present()
    expect(selectedChips(root, 'Sport')).toEqual(['Sport Hike'])
    expect(root.root.findAllByType(FormField)).toEqual([])
    expect(chipLabels(root)).toEqual([])
  })

  test('untouched, it starts by itself with no company', async () => {
    await present()
    await wait(PAST_COUNTDOWN_MS)
    expect(session()).toMatchObject({ sport: 'hike', company: [] })
    expect(presented()).toBe(false)
  })

  test('a tap on a chip stops the countdown for good, and "Start now" starts with the sport and the company shown', async () => {
    await present()
    await wait(2000)
    tapChip(root, 'Who is coming Ana')
    await wait(PAST_COUNTDOWN_MS)
    expect(session()).toBeNull()
    expect(presented()).toBe(true)
    await press('Sport Run')
    tapChip(root, 'Who is coming Ben')
    expect(selectedNames(root)).toEqual(['Who is coming Ben', 'Who is coming Ana'])
    await press('Start now')
    expect(session()).toMatchObject({ sport: 'run', company: ['Ana', 'Ben'] })
    expect(presented()).toBe(false)
  })

  test('a chip tapped twice leaves no company, and the countdown stopped', async () => {
    await present()
    tapChip(root, 'Who is coming Ana')
    tapChip(root, 'Who is coming Ana')
    await wait(PAST_COUNTDOWN_MS)
    expect(session()).toBeNull()
    await press('Start now')
    expect(session()?.company).toEqual([])
  })

  test('opening "+" stops the countdown for good, with no name given', async () => {
    await present()
    tapChip(root, 'Add a companion')
    await wait(PAST_COUNTDOWN_MS)
    act(() => {
      newNameBox(root)!.props.onBlur()
    })
    await wait(PAST_COUNTDOWN_MS)
    expect(session()).toBeNull()
    expect(presented()).toBe(true)
  })

  test('a name added with "+" comes along, as typed', async () => {
    await present()
    typeAndEnter(root, ' Zoé ')
    expect(selectedNames(root)).toEqual(['Who is coming Zoé'])
    await press('Start now')
    expect(session()?.company).toEqual(['Zoé'])
  })

  test('the box of "+" is the sheet\'s own input', async () => {
    await present()
    tapChip(root, 'Add a companion')
    expect(root.root.findByType(BottomSheetTextInput).props.accessibilityLabel).toBe('New companion')
  })

  test('closed with a company picked, it records nothing and opens again with none, "+" closed, its countdown running', async () => {
    await present()
    tapChip(root, 'Who is coming Ana')
    tapChip(root, 'Add a companion')
    close()
    await wait(PAST_COUNTDOWN_MS)
    expect(session()).toBeNull()
    await present()
    expect(selectedNames(root)).toEqual([])
    expect(newNameBox(root)).toBeUndefined()
    await wait(PAST_COUNTDOWN_MS)
    expect(session()).toMatchObject({ company: [] })
  })

  test('a start refused stores nothing of the company, and the next sheet opens with none', async () => {
    await present()
    tapChip(root, 'Who is coming Ana')
    typeAndEnter(root, 'Zoé')
    port.requestBackgroundAccess.mockResolvedValueOnce(false)
    await press('Start now')
    expect(alert).toHaveBeenCalledWith('Location permission needed', expect.any(String))
    expect(repo.startSession).not.toHaveBeenCalled()
    expect(session()).toBeNull()
    await present()
    expect(chipLabels(root)).toEqual(['Who is coming Ben', 'Who is coming Ana', 'Who is coming Anouk', 'Add a companion'])
    expect(selectedNames(root)).toEqual([])
  })
})

describe('the edit sheet', () => {
  const recording: RecordingSession = {
    id: 7, startedAt: 1000, linkedTrailId: null, pausedAt: null, pausedMs: 0, currentSegment: 0, segmentStartedAt: 1000, sport: 'hike', company: ['Ana'],
  }

  // The pencil and the sheet it presents, as the title line holds them.
  function EditHolder() {
    const { onOpen, sheet } = useEditSheet(useRecordingStore((s) => s.session!.sport))
    return (
      <>
        <Pressable accessibilityLabel="Change sport" onPress={onOpen} />
        <SportSheet {...sheet} />
      </>
    )
  }

  beforeEach(() => {
    row = recording
    useRecordingStore.setState({ session: recording })
    act(() => {
      root = create(<EditHolder />)
    })
  })

  const present = () => press('Change sport')

  const settle = () => act(() => jest.advanceTimersByTimeAsync(0))

  test("it opens on the session's sport and company, under the sports, with no start", async () => {
    await present()
    expect(selectedChips(root, 'Sport')).toEqual(['Sport Hike'])
    expect(root.root.findAllByType(FormField).map((field) => field.props.label)).toEqual(['Who is coming'])
    expect(selectedNames(root)).toEqual(['Who is coming Ana'])
    expect(root.root.findAll((node) => node.props.accessibilityLabel === 'Start now')).toEqual([])
  })

  test('a tap on a chip changes the company at once and leaves the sheet open', async () => {
    await present()
    tapChip(root, 'Who is coming Ben')
    await settle()
    expect(session()?.company).toEqual(['Ana', 'Ben'])
    expect(row?.company).toEqual(['Ana', 'Ben'])
    tapChip(root, 'Who is coming Ana')
    await settle()
    expect(session()?.company).toEqual(['Ben'])
    expect(selectedNames(root)).toEqual(['Who is coming Ben'])
    expect(presented()).toBe(true)
    expect(showToast).not.toHaveBeenCalled()
  })

  test('a name added with "+" joins the company at once and leaves the sheet open', async () => {
    await present()
    typeAndEnter(root, ' Zoé ')
    await settle()
    expect(session()?.company).toEqual(['Ana', 'Zoé'])
    expect(selectedNames(root)).toEqual(['Who is coming Ana', 'Who is coming Zoé'])
    expect(presented()).toBe(true)
  })

  test('chips tapped before the first change is written all count', async () => {
    await present()
    tapChip(root, 'Who is coming Ben')
    tapChip(root, 'Who is coming Anouk')
    expect(selectedNames(root)).toEqual(['Who is coming Ben', 'Who is coming Ana', 'Who is coming Anouk'])
    await settle()
    expect(session()?.company).toEqual(['Ana', 'Ben', 'Anouk'])
  })

  test('a failed change of company shows the old company and a toast, and leaves the sheet open', async () => {
    repo.markCompany.mockRejectedValueOnce(new Error('db gone'))
    await present()
    tapChip(root, 'Who is coming Ben')
    await settle()
    expect(session()?.company).toEqual(['Ana'])
    expect(selectedNames(root)).toEqual(['Who is coming Ana'])
    expect(jest.mocked(showToast).mock.calls).toEqual([['Could not change the company']])
    expect(presented()).toBe(true)
    tapChip(root, 'Who is coming Ben')
    await settle()
    expect(session()?.company).toEqual(['Ana', 'Ben'])
  })

  test('a failed change that a later one makes good shows no toast', async () => {
    repo.markCompany.mockRejectedValueOnce(new Error('db gone'))
    await present()
    tapChip(root, 'Who is coming Ben')
    tapChip(root, 'Who is coming Anouk')
    await settle()
    expect(session()?.company).toEqual(['Ana', 'Ben', 'Anouk'])
    expect(selectedNames(root)).toEqual(['Who is coming Ben', 'Who is coming Ana', 'Who is coming Anouk'])
    expect(showToast).not.toHaveBeenCalled()
  })

  test('when the last of two changes fails, the first stays, with a toast', async () => {
    repo.markCompany.mockImplementationOnce(async (_id, company) => {
      row = row && { ...row, company }
    })
    repo.markCompany.mockRejectedValueOnce(new Error('db gone'))
    await present()
    tapChip(root, 'Who is coming Ben')
    tapChip(root, 'Who is coming Anouk')
    await settle()
    expect(session()?.company).toEqual(['Ana', 'Ben'])
    expect(selectedNames(root)).toEqual(['Who is coming Ben', 'Who is coming Ana'])
    expect(jest.mocked(showToast).mock.calls).toEqual([['Could not change the company']])
  })

  test('a change of company that throws shows the old company and asks to try again', async () => {
    await present()
    repo.getActiveSession.mockRejectedValueOnce(new Error('db gone'))
    tapChip(root, 'Who is coming Ben')
    await settle()
    expect(selectedNames(root)).toEqual(['Who is coming Ana'])
    expect(alert).toHaveBeenCalledWith('Could not change the company', expect.any(String))
  })

  test('a tap on a sport changes the sport, keeps the company and closes the sheet', async () => {
    await present()
    await press('Sport Run')
    expect(session()).toEqual({ ...recording, sport: 'run' })
    expect(presented()).toBe(false)
    expect(showToast).not.toHaveBeenCalled()
  })

  test('a failed change of sport keeps the old sport and shows its own toast', async () => {
    repo.markSport.mockRejectedValueOnce(new Error('db gone'))
    await present()
    await press('Sport Run')
    expect(session()).toEqual(recording)
    expect(jest.mocked(showToast).mock.calls).toEqual([['Could not change the sport']])
    await present()
    expect(selectedChips(root, 'Sport')).toEqual(['Sport Hike'])
  })

  test('with People off it shows the sports alone, and a change of sport leaves the company as it is', async () => {
    act(() => {
      usePreferencesStore.setState({ featureSwitches: { people: false } })
    })
    await present()
    expect(selectedChips(root, 'Sport')).toEqual(['Sport Hike'])
    expect(root.root.findAllByType(FormField)).toEqual([])
    expect(chipLabels(root)).toEqual([])
    await press('Sport Run')
    expect(session()).toEqual({ ...recording, sport: 'run' })
    expect(repo.markCompany).not.toHaveBeenCalled()
  })
})
