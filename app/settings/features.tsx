import { View } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTheme } from '../../src/theme/useTheme'
import { FeatureList } from '../../src/settings/FeatureList'
import { hasFeaturePage } from '../../src/features/components'

// The app's features, scrolled to the one its address names, if any (`?feature=<code>`).
export default function FeaturesScreen() {
  const c = useTheme()
  const router = useRouter()
  const { feature } = useLocalSearchParams<{ feature?: string }>()
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FeatureList hasFeaturePage={hasFeaturePage} openPage={(code) => router.push(`/settings/${code}`)} scrollTo={feature} />
    </View>
  )
}
