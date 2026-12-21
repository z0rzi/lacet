import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { usePartShown } from '../../card/partShown'
import type { SectionProps } from '../../card/sectionProps'
import { SettingsLongPress } from '../../card/SettingsLongPress'
import { trailAhead, type RouteDisplay } from '../../elevation'
import { movingTimes } from '../../movingTime/movingTimes'
import { useCurveAndForm } from '../../recording/useCurveAndForm'
import type { Sport } from '../../sport/sport'
import { useTheme } from '../../theme/useTheme'
import { formatTrailAhead, type AheadLineKind } from '../../trails/format'
import { AHEAD_ICON_SIZE, AHEAD_LINE_GAP, AHEAD_TEXT_LINE, aheadLineHeight } from './aheadGeometry'

const AHEAD_ICONS: Record<AheadLineKind, keyof typeof MaterialCommunityIcons.glyphMap> = {
  end: 'flag-checkered',
  climb: 'image-filter-hdr',
  offTrail: 'map-marker-off',
}

// What is ahead on the trail a recording follows, from the graph's puck; with no puck, the one line
// says the walk is not on the trail, and with its place not known yet there is nothing to say. The
// icons are decorative, out of the accessibility tree: the text carries the meaning.
export function AheadSection(props: SectionProps) {
  if (props.card !== 'recording' || !props.trail || !props.display || props.puck === undefined) return null
  return <AheadLines sport={props.sport} display={props.display} puck={props.puck} />
}

// Laid out while nothing of them is shown too, on the curves and the Form then held: the curves are asked
// for and the Form measured only while they are. The collapsed card, when they are its head, has room for
// both unwrapped: a line that wraps keeps its icon beside its first words, which show first.
function AheadLines({ sport, display, puck }: { sport: Sport; display: RouteDisplay; puck: number | null }) {
  const c = useTheme()
  const seen = usePartShown() !== 'none'
  const iconRow = { height: aheadLineHeight(useWindowDimensions().fontScale) }
  const { curve, form, companionCurves } = useCurveAndForm(sport, display.profile, seen)
  const times = movingTimes(curve, form, companionCurves)
  return (
    <SettingsLongPress style={styles.ahead}>
      {formatTrailAhead(puck === null ? null : trailAhead(display, puck, times)).map((line) => (
        <View key={line.kind} style={styles.aheadLine}>
          <View style={[styles.icon, iconRow]} importantForAccessibility="no-hide-descendants">
            <MaterialCommunityIcons name={AHEAD_ICONS[line.kind]} size={AHEAD_ICON_SIZE} color={c.onSurface} />
          </View>
          <Text style={[styles.aheadText, { color: c.onSurface }]}>{line.text}</Text>
        </View>
      ))}
    </SettingsLongPress>
  )
}

const styles = StyleSheet.create({
  ahead: { gap: AHEAD_LINE_GAP },
  aheadLine: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  icon: { justifyContent: 'center' },
  aheadText: { fontSize: 15, lineHeight: AHEAD_TEXT_LINE, flexShrink: 1 },
})
