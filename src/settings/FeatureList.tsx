import { useRef } from 'react'
import { ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native'
import { SettingsRow, type SettingsRowTrailing } from '../components/SettingsRow'
import { FEATURES, featureIsOn, showsSwitch, type Feature, type FeatureCode } from '../features'
import type { FeaturePageCode } from '../features/components'
import { useTheme } from '../theme/useTheme'
import { usePreferencesStore } from './preferencesStore'

// The app's features in the list's order, each with its switch when it has one that changes
// something, and opening its page when it has one, whether it is on or off. It opens scrolled to the row
// of the feature given, at its top for none or a code no feature has, and is the walker's from there.
export function FeatureList({ hasFeaturePage, openPage, scrollTo }: {
  hasFeaturePage: (code: FeatureCode) => code is FeaturePageCode
  openPage: (code: FeaturePageCode) => void
  scrollTo?: string
}) {
  const c = useTheme()
  const switches = usePreferencesStore((s) => s.featureSwitches)
  const setFeatureOn = usePreferencesStore((s) => s.setFeatureOn)
  const scrollRef = useRef<ScrollView>(null)
  const scrolled = useRef(false)
  const onRowLayout = (code: FeatureCode) => ({ nativeEvent }: LayoutChangeEvent) => {
    if (code !== scrollTo || scrolled.current) return
    scrolled.current = true
    scrollRef.current?.scrollTo({ y: nativeEvent.layout.y, animated: false })
  }
  const trailing = (feature: Feature): SettingsRowTrailing | undefined => {
    const { code } = feature
    const onOpen = hasFeaturePage(code) ? () => openPage(code) : undefined
    if (!showsSwitch(feature)) return onOpen && { kind: 'chevron', onPress: onOpen }
    const toggle = { on: featureIsOn(feature.code, switches), onChange: (on: boolean) => setFeatureOn(feature.code, on) }
    return onOpen ? { kind: 'switch-and-page', ...toggle, onOpen } : { kind: 'switch', ...toggle }
  }
  return (
    <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
      <Text style={[styles.intro, { color: c.onSurfaceVariant }]}>
        {"The cards and the pill are arranged from the card's Edit."}
      </Text>
      {FEATURES.map((feature) => (
        <View key={feature.code} onLayout={onRowLayout(feature.code)}>
          <SettingsRow
            icon={feature.icon}
            label={feature.name}
            subtitle={feature.description}
            trailing={trailing(feature)}
          />
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 8 },
  intro: { fontSize: 13, marginBottom: 8 },
})
