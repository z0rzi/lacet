import type { ReactNode } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import { useTheme } from '../theme/useTheme'

// What a row ends with: the chevron of a row that opens a page, a switch, both, or nothing. With
// both, the row opens the page ("Open <label>") and the switch beside it is its own control.
export type SettingsRowTrailing =
  | { kind: 'chevron'; onPress: () => void }
  | { kind: 'switch'; on: boolean; onChange: (on: boolean) => void }
  | { kind: 'switch-and-page'; on: boolean; onChange: (on: boolean) => void; onOpen: () => void }

export function SettingsRow({
  icon,
  label,
  subtitle,
  trailing,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  subtitle?: string
  trailing?: SettingsRowTrailing
}) {
  const c = useTheme()
  const content: ReactNode = (
    <>
      <Ionicons name={icon} size={20} color={c.onSurface} />
      <View style={styles.texts}>
        <Text style={[styles.rowLabel, { color: c.onSurface }]}>{label}</Text>
        {subtitle !== undefined && <Text style={[styles.subtitle, { color: c.onSurfaceVariant }]}>{subtitle}</Text>}
      </View>
    </>
  )
  const rowStyle = [styles.row, { borderColor: c.panelDivider }]
  const chevron = <Ionicons name="chevron-forward" size={20} color={c.onSurfaceVariant} />
  const toggle = (on: boolean, onChange: (on: boolean) => void) => (
    <Switch
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      value={on}
      onValueChange={onChange}
      thumbColor={on ? c.switchThumbOn : c.switchThumbOff}
      trackColor={{ true: c.switchTrackOn, false: c.switchTrackOff }}
    />
  )
  switch (trailing?.kind) {
    case 'chevron':
      return (
        <Pressable accessibilityLabel={label} onPress={trailing.onPress} style={rowStyle}>
          {content}
          {chevron}
        </Pressable>
      )
    case 'switch':
      return (
        <View style={rowStyle}>
          {content}
          {toggle(trailing.on, trailing.onChange)}
        </View>
      )
    case 'switch-and-page':
      return (
        <View style={rowStyle}>
          <Pressable accessibilityLabel={`Open ${label}`} onPress={trailing.onOpen} style={styles.opens}>
            {content}
            {chevron}
          </Pressable>
          {toggle(trailing.on, trailing.onChange)}
        </View>
      )
    case undefined:
      return <View style={rowStyle}>{content}</View>
  }
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 12, borderWidth: 1, borderRadius: 12 },
  opens: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  texts: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 15 },
  subtitle: { fontSize: 13 },
})
