import { StyleSheet, View } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { afterTap } from './afterTap'
import { IconButton } from './IconButton'

const STAR_SIZE = 28

const starLabel = (stars: number) => (stars === 1 ? '1 star' : `${stars} stars`)

// A rating out of `count` stars: stars 1 to n lit for a rating of n. A tap on a star gives its
// rating, or none on the rating already given.
export function StarsInput({
  count,
  value,
  onChange,
}: {
  count: number
  value: number | null
  onChange: (value: number | null) => void
}) {
  const c = useTheme()
  const stars = Array.from({ length: count }, (_, index) => index + 1)
  return (
    <View style={styles.row}>
      {stars.map((star) => {
        const lit = value !== null && star <= value
        return (
          <IconButton
            key={star}
            icon={lit ? 'star' : 'star-outline'}
            color={lit ? c.rating : c.onSurfaceVariant}
            size={STAR_SIZE}
            accessibilityLabel={starLabel(star)}
            selected={lit}
            onPress={() => onChange(afterTap(value, star))}
          />
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
})
