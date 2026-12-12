import { ScrollView, StyleSheet, Text } from 'react-native'
import { SettingsRow, type SettingsRowTrailing } from '../components/SettingsRow'
import { FEATURES, featureIsOn, showsSwitch, type Feature, type FeatureCode } from '../features'
import type { FeaturePageCode } from '../features/components'
import { useTheme } from '../theme/useTheme'
import { usePreferencesStore } from './preferencesStore'

// The app's features in the list's order, each with its switch when it has one that changes
// something, and opening its page when it has one, whether it is on or off.
export function FeatureList({ hasFeaturePage, openPage }: {
  hasFeaturePage: (code: FeatureCode) => code is FeaturePageCode
  openPage: (code: FeaturePageCode) => void
}) {
  const c = useTheme()
  const switches = usePreferencesStore((s) => s.featureSwitches)
  const setFeatureOn = usePreferencesStore((s) => s.setFeatureOn)
  const trailing = (feature: Feature): SettingsRowTrailing | undefined => {
    const { code } = feature
    const onOpen = hasFeaturePage(code) ? () => openPage(code) : undefined
    if (!showsSwitch(feature)) return onOpen && { kind: 'chevron', onPress: onOpen }
    const toggle = { on: featureIsOn(feature.code, switches), onChange: (on: boolean) => setFeatureOn(feature.code, on) }
    return onOpen ? { kind: 'switch-and-page', ...toggle, onOpen } : { kind: 'switch', ...toggle }
  }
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
          trailing={trailing(feature)}
        />
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 8 },
  intro: { fontSize: 13, marginBottom: 8 },
})
