import { View } from 'react-native'
import { useTheme } from '../../src/theme/useTheme'
import { FeatureList } from '../../src/settings/FeatureList'

export default function FeaturesScreen() {
  const c = useTheme()
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <FeatureList />
    </View>
  )
}
