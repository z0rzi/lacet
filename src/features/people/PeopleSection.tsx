import type { SectionProps } from '../../card/sectionProps'
import { NamesSection } from '../../card/NamesSection'
import { people } from './people'

const [field] = people.fields

// Who was there on a saved activity, under its field's label and the feature's icon.
export function PeopleSection(props: SectionProps) {
  return <NamesSection section={props} field={field} icon={people.icon} />
}
