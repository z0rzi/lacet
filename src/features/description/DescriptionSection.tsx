import { StyleSheet, Text } from 'react-native'
import type { SectionProps } from '../../card/sectionProps'
import { SettingsLongPress } from '../../card/SettingsLongPress'
import { useTheme } from '../../theme/useTheme'
import { description } from './description'

const [field] = description.fields

function descriptionOf(props: SectionProps): string | null {
  switch (props.card) {
    case 'trail':
      return props.trail.description
    case 'recording':
      return props.trail?.description ?? null
    case 'activity':
      return props.activity[field.column]
  }
}

// The description of a card's subject: a trail's, an activity's, or that of the trail a recording
// follows. Beside a recording's live lines it is set apart, so it reads as reference: behind a divider,
// in the secondary text.
export function DescriptionSection(props: SectionProps) {
  const c = useTheme()
  const text = descriptionOf(props)
  if (text === null) return null
  if (props.card !== 'recording') {
    return (
      <SettingsLongPress>
        <Text style={[styles.description, { color: c.panelContent }]}>{text}</Text>
      </SettingsLongPress>
    )
  }
  return (
    <SettingsLongPress style={[styles.apart, { borderTopColor: c.panelDivider }]}>
      <Text style={[styles.apartText, { color: c.onSurfaceVariant }]}>{text}</Text>
    </SettingsLongPress>
  )
}

const styles = StyleSheet.create({
  description: { fontSize: 14, lineHeight: 20 },
  apart: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
  apartText: { fontSize: 13, lineHeight: 18 },
})
