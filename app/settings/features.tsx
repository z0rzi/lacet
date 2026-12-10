import { View } from 'react-native'
import { useRouter } from 'expo-router'
import { useTheme } from '../../src/theme/useTheme'
import { FeatureList } from '../../src/settings/FeatureList'

export default function FeaturesScreen() {
  const c = useTheme()
  const router = useRouter()
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FeatureList onOpenPage={(code) => router.push(`/settings/${code}`)} />
    </View>
  )
}
