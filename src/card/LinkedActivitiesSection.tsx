import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { FamilyList } from '../activities/FamilyList'
import { useTheme } from '../theme/useTheme'
import type { SectionProps } from './sectionProps'

// The family of a trail, or of a saved activity's linked trail, under the way to that trail.
export function LinkedActivitiesSection(props: SectionProps) {
  const c = useTheme()
  switch (props.card) {
    case 'trail':
      return <FamilyList trailId={props.trail.id} onSelectActivity={props.onSelectActivity} />
    case 'activity': {
      const { activity, onSelectActivity, onViewLinkedTrail } = props
      const { linkedTrail } = activity
      if (!linkedTrail) return null
      return (
        <View style={styles.linked}>
          <Pressable
            accessibilityLabel="View linked trail"
            onPress={() => onViewLinkedTrail(linkedTrail.id)}
            style={[styles.linkBtn, { borderColor: c.trailLine }]}
          >
            <Ionicons name="trail-sign-outline" size={18} color={c.trailLine} />
            <Text style={[styles.linkLabel, { color: c.trailLine }]} numberOfLines={1}>
              View linked trail: {linkedTrail.name}
            </Text>
          </Pressable>
          <FamilyList trailId={linkedTrail.id} shownActivityId={activity.id} onSelectActivity={onSelectActivity} />
        </View>
      )
    }
    case 'recording':
      return null
  }
}

const styles = StyleSheet.create({
  linked: { gap: 12 },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 14 },
  linkLabel: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
})
