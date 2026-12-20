import React, { useCallback } from 'react'
import { StyleSheet, Text } from 'react-native'
import {
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../theme/useTheme'
import { SHEET_SPRING } from './sheetSpring'
import { useSheetBackDismiss } from './useSheetBackDismiss'

// A modal sheet over the screen, as tall as its content, which scrolls past the room the screen
// leaves below the status bar: its backdrop, a swipe down or back closes it. Its holder presents it
// through the ref, and hears it closed, however it was, through `onDismiss`. With the keyboard open,
// a tap on one of its controls reaches the control at once, as in a form; the sheet raised above
// the keyboard comes back down when the keyboard closes.
export function ModalSheet({
  ref,
  title,
  subtitle,
  onDismiss,
  children,
}: {
  ref: React.RefObject<BottomSheetModal | null>
  title: string
  subtitle?: string
  onDismiss?: () => void
  children: React.ReactNode
}) {
  const c = useTheme()
  const insets = useSafeAreaInsets()
  const onChange = useSheetBackDismiss(useCallback(() => ref.current?.dismiss(), [ref]))
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} pressBehavior="close" />
    ),
    [],
  )

  return (
    <BottomSheetModal
      ref={ref}
      topInset={insets.top}
      animationConfigs={SHEET_SPRING}
      backdropComponent={renderBackdrop}
      onChange={onChange}
      onDismiss={onDismiss}
      keyboardBlurBehavior="restore"
      backgroundStyle={{ backgroundColor: c.panelBackground }}
      handleIndicatorStyle={{ backgroundColor: c.onSurfaceVariant }}
    >
      <BottomSheetScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, { color: c.panelContent }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: c.onSurfaceVariant }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
        {children}
      </BottomSheetScrollView>
    </BottomSheetModal>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingBottom: 28, gap: 10 },
  title: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  subtitle: { fontSize: 11, textAlign: 'center', marginBottom: 6 },
})
