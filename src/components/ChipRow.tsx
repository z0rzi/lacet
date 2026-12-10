import { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

// Chips side by side, wrapping onto the next line.
export function ChipRow({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
})
