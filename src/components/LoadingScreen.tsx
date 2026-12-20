import { StyleSheet, useColorScheme, View } from 'react-native'
import { LoadingLace } from '../../modules/loading-lace'
import { logEvent } from '../log'
import { useTheme } from '../theme/useTheme'
import { ErrorBoundary } from './ErrorBoundary'

// A page that loads faster than this shows no lace.
const QUIET_MS = 300
// The drawing's whole frame, in which the lace itself is about 70 tall.
const LACE_SIZE = 123

const NOT_DRAWN = 'the loading lace could not be drawn'

export function LoadingScreen() {
  const { background } = useTheme()
  const scheme = useColorScheme()
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      accessibilityLiveRegion="polite"
      style={[styles.center, { backgroundColor: background }]}
    >
      <ErrorBoundary fallback={() => null} log={{ level: 'warn', message: NOT_DRAWN }}>
        <LoadingLace
          // The lace is drawn for the mode it mounts in.
          key={scheme}
          dark={scheme === 'dark'}
          quietMs={QUIET_MS}
          onNotDrawn={({ nativeEvent: { errorClass } }) => logEvent('warn', 'error', NOT_DRAWN, { errorClass })}
          style={styles.lace}
        />
      </ErrorBoundary>
    </View>
  )
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lace: { width: LACE_SIZE, height: LACE_SIZE },
})
