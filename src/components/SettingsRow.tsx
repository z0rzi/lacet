import type { ReactNode } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import { useTheme } from '../theme/useTheme'

// What a row ends with: the chevron of a row that opens a page, a switch, or nothing.
type SettingsRowTrailing =
  | { kind: 'chevron'; onPress: () => void }
  | { kind: 'switch'; on: boolean; onChange: (on: boolean) => void }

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
  switch (trailing?.kind) {
    case 'chevron':
      return (
        <Pressable accessibilityLabel={label} onPress={trailing.onPress} style={rowStyle}>
          {content}
          <Ionicons name="chevron-forward" size={20} color={c.onSurfaceVariant} />
        </Pressable>
      )
    case 'switch':
      return (
        <View style={rowStyle}>
          {content}
          <Switch
            accessibilityLabel={label}
            accessibilityState={{ checked: trailing.on }}
            value={trailing.on}
            onValueChange={trailing.onChange}
            thumbColor={trailing.on ? c.switchThumbOn : c.switchThumbOff}
            trackColor={{ true: c.switchTrackOn, false: c.switchTrackOff }}
          />
        </View>
      )
    case undefined:
      return <View style={rowStyle}>{content}</View>
  }
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 12, borderWidth: 1, borderRadius: 12 },
  texts: { flex: 1, gap: 2 },
  rowLabel: { fontSize: 15 },
  subtitle: { fontSize: 13 },
})
