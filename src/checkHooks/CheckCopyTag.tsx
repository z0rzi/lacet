import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { openedSide } from '../data/side/openedSide'
import { useTheme } from '../theme/useTheme'
import { takePhoneBack } from './takePhoneBack'

// Above every screen while the app is on a check copy: it says so, and takes the owner back to their
// data in one tap. It has a boundary of its own, as the check hooks and the screens go on without it.
export function CheckCopyTag() {
  if (openedSide.name !== 'copy') return null
  return (
    <ErrorBoundary
      fallback={() => (
        <Text style={styles.bare} pointerEvents="none">
          Check copy
        </Text>
      )}
      log={{ level: 'error', message: 'the check copy tag was not drawn' }}
    >
      <Tag />
    </ErrorBoundary>
  )
}

// In the theme's colours reversed, so it stands out from every surface.
function Tag() {
  const c = useTheme()
  const { top } = useSafeAreaInsets()
  const ink = { color: c.surface }
  return (
    <View style={[styles.place, { top }]} pointerEvents="box-none">
      <View style={[styles.tag, { backgroundColor: c.onSurface }]}>
        <Ionicons name="flask" size={12} color={c.surface} />
        <Text style={[styles.text, ink]} allowFontScaling={false}>Check copy</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to my data" onPress={() => void takePhoneBack('tag')} style={styles.button}>
          <Text style={[styles.text, styles.action, ink]} allowFontScaling={false}>Back to my data</Text>
        </Pressable>
      </View>
    </View>
  )
}

// Under half the height of a header's row and of the map's pill, whatever the font size: the middle of
// their controls stays free.
const HEIGHT = 26

const styles = StyleSheet.create({
  place: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  tag: { height: HEIGHT, borderRadius: HEIGHT / 2, paddingLeft: 12, flexDirection: 'row', alignItems: 'center', gap: 5 },
  button: { height: HEIGHT, justifyContent: 'center', paddingLeft: 7, paddingRight: 14 },
  text: { fontSize: 13, fontWeight: '700' },
  action: { textDecorationLine: 'underline' },
  bare: { position: 'absolute', top: 32, alignSelf: 'center', color: '#FFFFFF', backgroundColor: '#000000' },
})
