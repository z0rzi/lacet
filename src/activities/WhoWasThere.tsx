import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import type { FeatureIcon } from '../features/features'
import { useTheme } from '../theme/useTheme'

// Who was there on an activity, as its card shows it: the names under their own label, so they are
// not read as part of the description.
export function WhoWasThere({ label, icon, names }: { label: string; icon: FeatureIcon; names: readonly string[] }) {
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
