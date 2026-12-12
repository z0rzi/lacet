import { useLocalSearchParams } from 'expo-router'
import { MessageScreen } from '../../src/components/MessageScreen'
import { featurePage } from '../../src/features/components'

// A feature's page, addressed by its code and titled in the root layout.
export default function FeaturePageScreen() {
  const { feature: code } = useLocalSearchParams<{ feature: string }>()
  const found = featurePage(code)
  if (!found) return <MessageScreen message="This page does not exist" />
  const { page: Page, feature } = found
  return <Page feature={feature} />
}
