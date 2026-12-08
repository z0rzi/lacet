import { Fragment } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { EnumBadge } from './EnumBadge'
import type { EnumValue } from '../fields/enumValue'

// An entity's summary lines in the secondary text, its badges, when it has any, leading the first on
// the same line, as its list row and its card show them.
export function EntitySummary({
  badges,
  lines: [first, ...rest],
}: {
  badges: readonly EnumValue[]
  lines: [string, ...string[]]
}) {
  const c = useTheme()
  return (
    <View style={styles.summary}>
      <Text style={[styles.line, { color: c.onSurfaceVariant }]}>
        {badges.map((badge) =>
          badge.open((field, value) => (
            <Fragment key={field.name}>
              <EnumBadge field={field} value={value} />
              {' · '}
            </Fragment>
          )),
        )}
        {first}
      </Text>
      {rest.map((line, index) => (
        <Text key={index} style={[styles.line, { color: c.onSurfaceVariant }]}>
          {line}
        </Text>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  summary: { gap: 4 },
  line: { fontSize: 13 },
})
