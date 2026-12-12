import { View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTheme } from '../../src/theme/useTheme'
import { FeatureList } from '../../src/settings/FeatureList'
import { hasFeaturePage } from '../../src/features/components'

export default function FeaturesScreen() {
  const c = useTheme()
  const router = useRouter()
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FeatureList hasFeaturePage={hasFeaturePage} openPage={(code) => router.push(`/settings/${code}`)} />
    </View>
  )
}
