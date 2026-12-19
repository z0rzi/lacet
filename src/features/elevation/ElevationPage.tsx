import { ScrollView, StyleSheet, Text } from 'react-native'
import { SettingsChoice, type SettingsOption } from '../../components/SettingsChoice'
import { ELEVATION_SMOOTHING_PRESETS, usePreferencesStore } from '../../settings/preferencesStore'
import { useTheme } from '../../theme/useTheme'

const SMOOTHING_OPTIONS: SettingsOption<number>[] = ELEVATION_SMOOTHING_PRESETS.map((m) => ({
  value: m,
  label: m === 0 ? 'Off' : `${m} m`,
  accessibilityLabel: `Smoothing ${m === 0 ? 'off' : m + ' m'}`,
}))

export function ElevationPage() {
  const c = useTheme()
  const elevationSmoothingMeters = usePreferencesStore((s) => s.elevationSmoothingMeters)
  const setElevationSmoothing = usePreferencesStore((s) => s.setElevationSmoothing)
  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={styles.content}>
      <SettingsChoice
        title="Elevation smoothing"
        options={SMOOTHING_OPTIONS}
        value={elevationSmoothingMeters}
        onChange={setElevationSmoothing}
      />
      <Text style={[styles.explanation, { color: c.onSurfaceVariant }]}>
        Evens out the slope colours of the elevation graph and the route.
      </Text>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingBottom: 16 },
  explanation: { fontSize: 13, marginTop: 8 },
})
