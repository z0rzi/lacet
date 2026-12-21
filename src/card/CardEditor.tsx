import type { ReactNode } from 'react'
import { Alert, StyleSheet, Text, View, type AccessibilityActionEvent, type StyleProp, type ViewStyle } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { AccentButton } from '../components/AccentButton'
import { COMPACT_WIDTH, IconButton } from '../components/IconButton'
import { ReorderHandle, ReorderList } from '../reorder/ReorderList'
import { usePreferencesStore } from '../settings/preferencesStore'
import { sportInfo } from '../sport/sport'
import { ControlTokens } from '../theme/tokens'
import { useTheme } from '../theme/useTheme'
import { CardAction } from './CardAction'
import type { LayoutChange } from './layoutChanges'
import { cardSubject, type SectionProps } from './sectionProps'
import { SectionSettings } from './SectionSettings'
import { canBeHead, isArranged, sectionName, type SectionCode } from './sections'
import { SettingsLongPress } from './SettingsLongPress'
import { useCardSections } from './useCardSections'

// What an open card shows under its head while it is arranged: its sections, the hidden ones apart, each
// change kept as it is made, for this card and the subject's sport alone.
export function CardEditor({ onDone, ...props }: SectionProps & { onDone: () => void }) {
  const c = useTheme()
  const router = useRouter()
  const subject = cardSubject(props)
  const { card, sport } = subject
  const { head, sections, hidden } = useCardSections(props)
  const arranged = usePreferencesStore((s) => isArranged(sport, card, s.cardLayouts))
  const changeCardLayout = usePreferencesStore((s) => s.changeCardLayout)
  const resetCardLayout = usePreferencesStore((s) => s.resetCardLayout)

  const thisCard = `the ${card} card for ${sportInfo(sport).titleForm}`
  const change = (made: LayoutChange) => changeCardLayout(subject, made)
  const confirmReset = () =>
    Alert.alert(`Reset ${thisCard}?`, 'Its sections go back to their default arrangement. The other cards stay as they are.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => resetCardLayout(sport, card) },
    ])

  return (
    <>
      <View style={styles.scope}>
        <Text style={[styles.scopeText, { color: c.panelContent }]}>{`Editing ${thisCard}`}</Text>
        <AccentButton label="Done" onPress={onDone} />
      </View>
      <View>
        {head && <HeadRow section={head.section} />}
        <ReorderList
          rows={sections}
          renderRow={(section, place) => (
            <ShownRow section={section} place={place} last={sections.length - 1} onChange={change} />
          )}
          onReorder={(order, section) => change({ kind: 'move', section, to: order.indexOf(section) })}
        />
        {hidden.length > 0 && (
          <Text accessibilityRole="header" style={[styles.heading, { color: c.onSurfaceVariant }]}>
            Hidden
          </Text>
        )}
        {hidden.map((section) => (
          <HiddenRow key={section} section={section} onChange={change} />
        ))}
      </View>
      <View>
        <CardAction icon="settings-outline" label="More features in Settings" onPress={() => router.push('/settings/features')} />
        <CardAction icon="refresh-outline" label={`Reset ${thisCard}`} disabled={!arranged} onPress={confirmReset} />
      </View>
    </>
  )
}

function HeadRow({ section }: { section: SectionCode }) {
  const c = useTheme()
  const name = sectionName(section)
  return (
    <View accessible accessibilityLabel={`${name}, starred`}>
      <RowSettings section={section} style={styles.row}>
        <View style={styles.name}>
          <RowName name={name} />
        </View>
        <Slot>
          <Ionicons name="star" size={20} color={c.controlAccent} />
        </Slot>
        <Slot />
        <Slot />
      </RowSettings>
    </View>
  )
}

// A section under the title, dragged by its handle. A screen reader moves it from its name.
function ShownRow({
  section,
  place,
  last,
  onChange,
}: {
  section: SectionCode
  place: number
  // The last place among the sections under the title.
  last: number
  onChange: (change: LayoutChange) => void
}) {
  const c = useTheme()
  const name = sectionName(section)
  const moves = [
    { name: 'up', label: 'Move up', to: place - 1 },
    { name: 'down', label: 'Move down', to: place + 1 },
  ].filter(({ to }) => to >= 0 && to <= last)
  const onMove = ({ nativeEvent }: AccessibilityActionEvent) => {
    const move = moves.find(({ name: asked }) => asked === nativeEvent.actionName)
    if (move) onChange({ kind: 'move', section, to: move.to })
  }
  return (
    <View style={styles.row}>
      <View
        accessible
        accessibilityLabel={name}
        accessibilityActions={moves.map(({ name: action, label }) => ({ name: action, label }))}
        onAccessibilityAction={onMove}
        style={styles.nameAndActions}
      >
        <RowSettings section={section} style={styles.name}>
          <RowName name={name} />
        </RowSettings>
      </View>
      {canBeHead(section) && (
        <IconButton
          compact
          icon="star-outline"
          color={c.onSurfaceVariant}
          accessibilityLabel={`Star ${name}`}
          onPress={() => onChange({ kind: 'star', section })}
        />
      )}
      <IconButton
        compact
        icon="eye-outline"
        color={c.onSurfaceVariant}
        accessibilityLabel={`Hide ${name}`}
        onPress={() => onChange({ kind: 'hide', section })}
      />
      <ReorderHandle label={`Drag ${name}`} />
    </View>
  )
}

function HiddenRow({ section, onChange }: { section: SectionCode; onChange: (change: LayoutChange) => void }) {
  const c = useTheme()
  const name = sectionName(section)
  return (
    <View style={styles.row}>
      <RowSettings section={section} style={[styles.name, styles.dimmed]}>
        <RowName name={name} />
      </RowSettings>
      <IconButton
        compact
        icon="eye-off-outline"
        color={c.onSurfaceVariant}
        accessibilityLabel={`Show ${name}`}
        onPress={() => onChange({ kind: 'show', section })}
      />
      <RowSettings section={section} style={styles.fullHeight}>
        <Slot />
      </RowSettings>
    </View>
  )
}

// A part of a row with no control in it, where a long-press opens the settings, as on the section itself.
function RowSettings({ section, style, children }: { section: SectionCode; style: StyleProp<ViewStyle>; children: ReactNode }) {
  return (
    <SectionSettings section={section}>
      <SettingsLongPress style={style}>{children}</SettingsLongPress>
    </SectionSettings>
  )
}

function RowName({ name }: { name: string }) {
  const c = useTheme()
  return <Text style={[styles.nameText, { color: c.panelContent }]}>{name}</Text>
}

// The width of a row's control, held when the row has none there, so the stars line up and the eyes do.
function Slot({ children }: { children?: ReactNode }) {
  return <View style={styles.slot}>{children}</View>
}

const styles = StyleSheet.create({
  scope: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  scopeText: { flex: 1, fontSize: 15, fontWeight: '600' },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center' },
  nameAndActions: { flex: 1, alignSelf: 'stretch' },
  name: { flex: 1, alignSelf: 'stretch', justifyContent: 'center' },
  nameText: { fontSize: 15 },
  slot: { width: COMPACT_WIDTH, alignItems: 'center' },
  fullHeight: { alignSelf: 'stretch' },
  heading: { fontSize: 13, fontWeight: '600', marginTop: 12 },
  dimmed: { opacity: ControlTokens.disabledOpacity },
})
