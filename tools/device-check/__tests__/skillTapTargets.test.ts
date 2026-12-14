import { collectSourceFiles } from '../../../src/architecture/sourceScan'
import { valueLabel } from '../../../src/components/enumField'
import { sportField } from '../../../src/sport/sport'
import { skillSection } from './support/skillText'

// The labels a source file spells out: an accessibility label or a label given as a literal, the
// text of a <Text>. A placeholder is none of them, since a filled field does not show it; nor is a
// screen's title, which a tap does nothing on and which may read the same as a button.
function labelsIn(source: string): string[] {
  const literals = [...source.matchAll(/\b(?:accessibilityLabel|label)(?:=|: )(['"])(.+?)\1/g)].map((m) => m[2])
  const texts = [...source.matchAll(/>([^<>{}]+)<\/Text>/g)].map((m) => m[1].trim())
  return [...literals, ...texts]
}

const SPORT_CHIPS = sportField.values.map((sport) => valueLabel(sportField, sport))
const ANDROID_PICKER_LABELS = ['Show roots']

// The bold names of "## Test data", save the ones that open a list item, which name the item.
const tapTargets = () =>
  [...skillSection('Test data').replace(/^- \*\*[^*]+\*\*/gm, '').matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1].replace(/\s+/g, ' '))

describe("the tap targets of the skill's Test data", () => {
  it('are labels of controls on screen', () => {
    const labels = new Set([...SPORT_CHIPS, ...ANDROID_PICKER_LABELS, ...collectSourceFiles().flatMap((file) => labelsIn(file.content))])
    const targets = tapTargets()
    expect(targets).toContain('Start recording')
    expect(targets.filter((target) => !labels.has(target))).toEqual([])
  })
})

describe('labelsIn', () => {
  it('reads accessibility labels, labels and texts', () => {
    expect(labelsIn(`<Button accessibilityLabel="Save" /><Text style={s}>Add a file</Text>`)).toEqual(['Save', 'Add a file'])
    expect(labelsIn(`{ label: 'Trails', actions: { accessibilityLabel: 'Trail actions' } }`)).toEqual(['Trails', 'Trail actions'])
  })

  it('leaves out placeholders and screen titles', () => {
    expect(labelsIn(`<FormTextInput placeholder="Activity name" />`)).toEqual([])
    expect(labelsIn(`options={{ title: 'Save activity' }}`)).toEqual([])
  })
})
