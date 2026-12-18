// The metrics grid's text lines, in dp at the phone's normal font size, and the room around them. Each
// text declares its line height, so the first row's height is known with nothing laid out.
export const METRIC_VALUE_LINE = 20
export const METRIC_LABEL_LINE = 15
export const METRIC_LABEL_GAP = 2
export const METRICS_PADDING = 12

// The grid's top down to the end of its first row, its labels on one line. A label that wraps goes on
// below it.
export function metricsFirstRowHeight(fontScale: number): number {
  return METRICS_PADDING + (METRIC_VALUE_LINE + METRIC_LABEL_LINE) * fontScale + METRIC_LABEL_GAP
}
