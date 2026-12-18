import { WhoWasThere } from '../../activities/WhoWasThere'
import type { SectionProps } from '../../card/sectionProps'
import { people } from './people'

const [field] = people.fields

// Who was there on a saved activity, under its field's label and the feature's icon.
export function PeopleSection(props: SectionProps) {
  if (props.card !== 'activity') return null
  const names = props.activity[field.code]
  if (names.length === 0) return null
  return <WhoWasThere label={field.label} icon={people.icon} names={names} />
}
