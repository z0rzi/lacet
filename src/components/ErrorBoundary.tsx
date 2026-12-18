import { Component, ErrorInfo, ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { logEvent, type LogLevel } from '../log'

function ErrorFallback({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const c = useTheme()
  return (
    <View style={[styles.container, { backgroundColor: c.background }]}>
      <Text style={[styles.title, { color: c.onSurface }]}>Something went wrong</Text>
      <Text style={[styles.message, { color: c.onSurfaceVariant }]}>{error.message}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Try again"
        onPress={onRetry}
        style={[styles.button, { backgroundColor: c.controlAccent }]}
      >
        <Text style={[styles.buttonLabel, { color: c.onControlAccent }]}>Try again</Text>
      </Pressable>
    </View>
  )
}

interface Props {
  // What stands in for the children once one of them has thrown; `retry` draws them again.
  fallback: (error: Error, retry: () => void) => ReactNode
  // The line the error is written under, its message and stack added to the detail.
  log: { level: LogLevel; message: string; detail?: Record<string, unknown> }
  // What the children draw, by name: once they have thrown, a new one draws them again.
  retryOn?: string
  children: ReactNode
}

interface State {
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  // A render error's JS stack points into React's internals; componentStack is what names the
  // component that failed.
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const { level, message, detail } = this.props.log
    logEvent(level, 'error', message, {
      ...detail,
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
    })
  }

  // An error that came with the new value is that value's own, and stays.
  componentDidUpdate(previous: Props, { error }: State) {
    if (error && this.state.error && previous.retryOn !== this.props.retryOn) this.reset()
  }

  reset = () => this.setState({ error: null })

  render() {
    if (this.state.error) return this.props.fallback(this.state.error, this.reset)
    return this.props.children
  }
}

// The last resort, around the whole app.
export function RootErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary
      fallback={(error, retry) => <ErrorFallback error={error} onRetry={retry} />}
      log={{ level: 'error', message: 'error boundary caught a render error' }}
    >
      {children}
    </ErrorBoundary>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  title: { fontSize: 20, fontWeight: '700' },
  message: { fontSize: 14, textAlign: 'center' },
  button: { borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  buttonLabel: { fontSize: 16, fontWeight: '700' },
})
