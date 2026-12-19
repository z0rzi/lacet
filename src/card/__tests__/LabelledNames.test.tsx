import { Text } from 'react-native'
import { act, create, type ReactTestRenderer } from 'react-test-renderer'
import { LabelledNames } from '../LabelledNames'

let root: ReactTestRenderer

afterEach(() => act(() => root.unmount()))

// The words it shows; the icon's glyph, a character of no alphabet, is a text of its own.
const texts = () =>
  root.root.findAllByType(Text).map((text) => [text.props.children].flat().join('')).filter((words) => /\p{L}/u.test(words))

test('lists the names under the label and beside the icon it is given', () => {
  act(() => {
    root = create(<LabelledNames label="Who was there" icon="people-outline" names={['Ana', 'Ben', 'Cleo']} />)
  })
  expect(texts()).toEqual(['Who was there', 'Ana, Ben, Cleo'])
  expect(root.root.findAll((node) => node.props.name === 'people-outline', { deep: false })).toHaveLength(1)
})
