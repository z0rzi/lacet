import { StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../theme/useTheme'

// A screen that says one thing, in its middle: an empty list, a page that does not exist.
export function MessageScreen({ message }: { message: string }) {
  const c = useTheme()
  return (
    <View style={[styles.center, { backgroundColor: c.background }]}>
      <Text style={{ color: c.onSurfaceVariant, fontSize: 16 }}>{message}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
