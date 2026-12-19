import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { FeatureIcon } from '../features/feature'
import { useTheme } from '../theme/useTheme'

// A links field's names on an activity, as its card shows them: under their own label and icon, so
// they are not read as part of the description, nor as another field's names.
export function LabelledNames({ label, icon, names }: { label: string; icon: FeatureIcon; names: readonly string[] }) {
  const c = useTheme()
  return (
    <View style={styles.block}>
      <View style={styles.labelRow}>
        <Ionicons name={icon} size={16} color={c.onSurfaceVariant} />
        <Text style={[styles.label, { color: c.onSurfaceVariant }]}>{label}</Text>
      </View>
      <Text style={[styles.names, { color: c.panelContent }]}>{names.join(', ')}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  block: { gap: 4 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontSize: 13, fontWeight: '600' },
  names: { fontSize: 14, lineHeight: 20 },
})
