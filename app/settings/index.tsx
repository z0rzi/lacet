import { ScrollView, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { useTheme } from '../../src/theme/useTheme'
import { SettingsRow } from '../../src/components/SettingsRow'

export default function Screen() {
  const c = useTheme()
  const router = useRouter()
  return (
    <ScrollView style={{ backgroundColor: c.background }} contentContainerStyle={styles.content}>
      <SettingsRow
        icon="apps-outline"
        label="Features"
        trailing={{ kind: 'chevron', onPress: () => router.push('/settings/features') }}
      />
      <SettingsRow
        icon="cloud-download-outline"
        label="Offline maps"
        trailing={{ kind: 'chevron', onPress: () => router.push('/settings/offline') }}
      />
      <SettingsRow
        icon="document-text-outline"
        label="Debug log"
        trailing={{ kind: 'chevron', onPress: () => router.push('/settings/log') }}
      />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 8 },
})
