import type { SectionProps } from '../../card/sectionProps'
import { NamesSection } from '../../card/NamesSection'
import { tags } from './tags'

const [field] = tags.fields

// The tags of a saved activity, under their field's label and the feature's icon.
export function TagsSection(props: SectionProps) {
  return <NamesSection section={props} field={field} icon={tags.icon} />
}
