import { Pressable, StyleSheet, Text, View, type ViewProps } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { METRIC_LABEL_GAP, METRIC_LABEL_LINE, METRIC_VALUE_LINE, METRICS_PADDING } from './metricsGeometry'
import { rowsOf } from './rowsOf'

export interface MetricTile {
  label: string
  value: string
  onPress?: () => void
  accessibilityLabel?: string
}

const COLUMNS = 3
const VALUE_SIZE = 15
const VALUE_MIN_SIZE = 11

export function MetricsGrid({
  items,
  bare = false,
  rowAccessibility,
}: {
  items: MetricTile[]
  // Without the grid's own surface, on one it lies on already.
  bare?: boolean
  // Each row's accessibility, by its index, for what holds the grid and crops it.
  rowAccessibility?: (index: number) => ViewProps['importantForAccessibility']
}) {
  const c = useTheme()
  return (
    <View style={[styles.metrics, !bare && { backgroundColor: c.surface }]}>
      {rowsOf(items, COLUMNS).map((row, index) => (
        <View key={index} style={styles.row} importantForAccessibility={rowAccessibility?.(index)}>
          {row.map((item) => {
            const body = (
              <>
                <Text
                  style={[styles.metricValue, { color: c.onSurface }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={VALUE_MIN_SIZE / VALUE_SIZE}
                >
                  {item.value}
                </Text>
                <Text style={[styles.metricLabel, { color: c.onSurfaceVariant }]} numberOfLines={2}>
                  {item.label}
                </Text>
              </>
            )
            return item.onPress ? (
              <Pressable
                key={item.label}
                onPress={item.onPress}
                accessibilityLabel={item.accessibilityLabel}
                style={styles.metricItem}
              >
                {body}
              </Pressable>
            ) : (
              <View key={item.label} style={styles.metricItem}>
                {body}
              </View>
            )
          })}
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  metrics: { borderRadius: 12, padding: METRICS_PADDING, gap: 12 },
  row: { flexDirection: 'row' },
  metricItem: { width: `${100 / COLUMNS}%`, alignItems: 'center', paddingHorizontal: 4 },
  metricValue: {
    fontSize: VALUE_SIZE,
    lineHeight: METRIC_VALUE_LINE,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  metricLabel: { fontSize: 11, lineHeight: METRIC_LABEL_LINE, marginTop: METRIC_LABEL_GAP, textAlign: 'center' },
})
