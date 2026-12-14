import { Text } from 'react-native'
import { useTheme } from '../theme/useTheme'
import type { Badge } from '../fields/badge'

export function BadgeText({ badge }: { badge: Badge }) {
  const c = useTheme()
  return (
    <Text accessibilityLabel={badge.spoken} style={{ color: badge.color(c), fontSize: 12, fontWeight: '600' }}>
      {badge.text}
    </Text>
  )
}
