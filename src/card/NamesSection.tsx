import { LabelledNames } from './LabelledNames'
import type { FeatureIcon } from '../features/feature'
import type { LinksField } from '../fields/storedFields'
import type { SectionProps } from './sectionProps'
import { SettingsLongPress } from './SettingsLongPress'

// A links field's section, given the section's props: its names on a saved activity, under the
// field's label and the icon given, and nothing when the activity has none.
export function NamesSection({ section, field, icon }: { section: SectionProps; field: LinksField; icon: FeatureIcon }) {
  if (section.card !== 'activity') return null
  const names = section.activity[field.code]
  if (names.length === 0) return null
  return (
    <SettingsLongPress>
      <LabelledNames label={field.label} icon={icon} names={names} />
    </SettingsLongPress>
  )
}
