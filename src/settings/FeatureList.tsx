import { ScrollView, StyleSheet, Text } from 'react-native'
import { SettingsRow } from '../components/SettingsRow'
import { FEATURES, featureIsOn, showsSwitch } from '../features/features'
import { useTheme } from '../theme/useTheme'
import { usePreferencesStore } from './preferencesStore'

// The app's features in the list's order, each with its switch when it has one that changes something.
export function FeatureList() {
  const c = useTheme()
  const switches = usePreferencesStore((s) => s.featureSwitches)
  const setFeatureOn = usePreferencesStore((s) => s.setFeatureOn)
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={[styles.intro, { color: c.onSurfaceVariant }]}>
        {"The cards and the pill are arranged from the card's Edit."}
      </Text>
      {FEATURES.map((feature) => (
        <SettingsRow
          key={feature.code}
          icon={feature.icon}
          label={feature.name}
          subtitle={feature.description}
          trailing={
            showsSwitch(feature)
              ? { kind: 'switch', on: featureIsOn(feature.code, switches), onChange: (on) => setFeatureOn(feature.code, on) }
              : undefined
          }
        />
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 8 },
  intro: { fontSize: 13, marginBottom: 8 },
})
