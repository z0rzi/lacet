jest.mock('@gorhom/bottom-sheet', () => jest.requireActual('@gorhom/bottom-sheet/mock'))
jest.mock('../../components/toast', () => ({ showToast: jest.fn() }))
jest.mock('react-native-keyboard-controller', () => ({ KeyboardAwareScrollView: jest.requireActual('react-native').View }))
jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default)
jest.mock('../../log', () => ({ ...jest.requireActual('../../log/errorClass'), logEvent: jest.fn() }))
jest.mock('../../data/activities', () => ({ activitiesRepository: { listOverviewRows: jest.fn(async () => []) } }))
jest.mock('../../data/namedLinks', () => {
  const repositories = new Map<string, object>()
  return {
    namesRepository: (pair: string) => {
      if (!repositories.has(pair)) {
        repositories.set(pair, { list: jest.fn(async () => []), rename: jest.fn(), merge: jest.fn(), remove: jest.fn(async () => 4) })
      }
      return repositories.get(pair)
    },
  }
})

import { BottomSheetModal } from '@gorhom/bottom-sheet'
import type { ComponentType } from 'react'
import { Alert, type AlertButton, Modal, Text, TextInput } from 'react-native'
import { act, create, type ReactTestInstance, type ReactTestRenderer } from 'react-test-renderer'
import { namesRepository } from '../../data/namedLinks'
import { FEATURES } from '../../features'
import type { FeatureDeclaration, FeaturePageProps } from '../../features/feature'
import { PeoplePage } from '../../features/people/PeoplePage'
import { TagsPage } from '../../features/tags/TagsPage'
import type { NamedLinksPairCode } from '../../fields/storedFields'
import { NAMES_STORES } from '../../store/namesStore'

const feature = (code: string) => FEATURES.find((f) => f.code === code)!

// Each pair's page, the feature it opens with, what one name is called, its empty message and two
// names, the second renamed onto the first.
const PAGES: Record<
  NamedLinksPairCode,
  { feature: FeatureDeclaration; Page: ComponentType<FeaturePageProps>; Noun: string; emptyMessage: string; names: [string, string] }
> = {
  companions: {
    feature: feature('people'), Page: PeoplePage, Noun: 'Companion',
    emptyMessage: 'No one yet. Add people when you save an activity.', names: ['Ana', 'Anna'],
  },
  tags: {
    feature: feature('tags'), Page: TagsPage, Noun: 'Tag',
    emptyMessage: 'No tags yet. Add tags when you save an activity.', names: ['snow', 'snowy'],
  },
}

const PAIRS = Object.keys(PAGES) as NamedLinksPairCode[]

let root: ReactTestRenderer
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})

beforeEach(() => {
  jest.clearAllMocks()
  for (const pair of PAIRS) NAMES_STORES[pair].setState({ names: [] })
})

afterEach(() => act(() => root.unmount()))

const texts = () => root.root.findAllByType(Text).map((node) => [node.props.children].flat().join(''))

const press = async (label: string, within: ReactTestInstance = root.root) => {
  await act(async () => within.findAll((node) => node.props.accessibilityLabel === label && typeof node.props.onPress === 'function')[0].props.onPress())
}

const lastAlert = () => {
  const [title, message, buttons] = alert.mock.lastCall as [string, string, AlertButton[]]
  return { title, message, button: (text: string) => buttons.find((b) => b.text === text)! }
}

describe.each(PAIRS)("the %s' page", (pair) => {
  const { feature: shown, Page, Noun, emptyMessage, names: [first, second] } = PAGES[pair]
  const others = PAIRS.filter((other) => other !== pair)
  const FIRST = { id: 1, name: first, activityStarts: [10, 20] }
  const SECOND = { id: 2, name: second, activityStarts: [30] }

  // Each ⋮ reports a frame when measured, as on the phone.
  function render() {
    act(() => {
      root = create(<Page feature={shown} />)
    })
    for (const node of root.root.findAll((n) => n.props.accessibilityLabel === `${Noun} actions` && n.instance?.measureInWindow)) {
      node.instance.measureInWindow = (report: (...frame: number[]) => void) => report(300, 100, 44, 44)
    }
  }

  test('with no name, says its empty message', () => {
    render()
    expect(texts()).toContain(emptyMessage)
  })

  test("lists the pair's names from its store, each with its count, and no other pair's", () => {
    for (const other of others) NAMES_STORES[other].setState({ names: [{ id: 9, name: 'Elsewhere', activityStarts: [10] }] })
    NAMES_STORES[pair].setState({ names: [FIRST, SECOND] })
    render()
    expect(texts()).toEqual(expect.arrayContaining([first, '2 activities', second, '1 activity']))
    expect(texts()).not.toContain('Elsewhere')
    expect(root.root.findAll((node) => node.props.accessibilityLabel === `${Noun} actions`).length).toBeGreaterThan(0)
  })

  test(`a rename onto another name asks "Merge ${Noun.toLowerCase()}", and the merge goes to the pair`, async () => {
    NAMES_STORES[pair].setState({ names: [FIRST, SECOND] })
    jest.mocked(namesRepository(pair).rename).mockResolvedValue({ kind: 'taken', id: 1 })
    jest.mocked(namesRepository(pair).merge).mockResolvedValue(1)
    render()
    await press(`Actions for ${second}`)
    await press('Rename', root.root.findAllByType(Modal)[0])
    act(() => {
      root.root.findByType(TextInput).props.onChangeText(first.toUpperCase())
    })
    await press('Rename', root.root.findByType(BottomSheetModal))
    expect(lastAlert().title).toBe(`Merge ${Noun.toLowerCase()}`)
    expect(lastAlert().message).toBe(`Merge "${second}" into "${first}"? Every activity with "${second}" will list "${first}".`)
    await act(async () => lastAlert().button('Merge').onPress?.())
    expect(namesRepository(pair).merge).toHaveBeenCalledWith(2, 1)
    for (const other of others) expect(namesRepository(other).merge).not.toHaveBeenCalled()
  })

  test(`a delete asks "Delete ${Noun.toLowerCase()}" with its count, and goes to the pair`, async () => {
    NAMES_STORES[pair].setState({ names: [FIRST] })
    render()
    await press(`Actions for ${first}`)
    await press('Delete', root.root.findAllByType(Modal)[0])
    expect(lastAlert().title).toBe(`Delete ${Noun.toLowerCase()}`)
    expect(lastAlert().message).toBe(`Delete "${first}"? "${first}" is removed from 2 activities. The activities are kept.`)
    await act(async () => lastAlert().button('Delete').onPress?.())
    expect(namesRepository(pair).remove).toHaveBeenCalledWith(1)
    for (const other of others) expect(namesRepository(other).remove).not.toHaveBeenCalled()
  })
})
