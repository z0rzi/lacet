import { StyleSheet, Text, View } from 'react-native'
import { MaterialCommunityIcons } from '@expo/vector-icons'
import { Trail } from '../data/trails/types'
import { trailAhead, type RouteDisplay } from '../elevation'
import { movingTimes } from '../movingTime/personalCurve'
import { useDetailsShown } from '../map/detailsShown'
import { useTheme } from '../theme/useTheme'
import { IconButton } from '../components/IconButton'
import { showToast } from '../components/toast'
import { TrailDescription } from '../trails/TrailDescription'
import { TrailSummaryRow } from '../trails/TrailSummaryRow'
import { formatTrailAhead, type AheadLineKind } from '../trails/format'
import { CardTitleText } from '../components/CardRows'
import { sportField, type Sport } from '../sport/sport'
import { recordingTitle } from './recordingTitle'
import { SportSheet } from './SportSheet'
import { useCurveAndForm } from './useCurveAndForm'
import { useSportChangeSheet } from './useSportChangeSheet'

const AHEAD_ICONS: Record<AheadLineKind, keyof typeof MaterialCommunityIcons.glyphMap> = {
  end: 'flag-checkered',
  climb: 'image-filter-hdr',
  offTrail: 'map-marker-off',
}

// The pencil's glyph fills more of its box than the cross's: drawn smaller, the two read as one size.
const PENCIL_SIZE = 16

// The open sheet's details while recording or paused. They open on the title line: the sport and the
// trail followed, a pencil that changes the sport, and a way to end the trail. Along a trail, its
// summary as the Trails list shows it, what is ahead on it from the graph's puck, and its description
// set apart. The figures and the location state are the top pill's. A trail with no elevation profile
// has no route display, so no ahead lines; with a display but no puck, the one line says the walk is
// not on the trail. Their icons are decorative, out of the accessibility tree: the text carries the
// meaning.
export function RecordingInfoSheet({
  sport,
  trail,
  display,
  puck,
  onRemoveTrail,
}: {
  sport: Sport
  trail: Trail | null
  display: RouteDisplay | null
  puck: number | null
  onRemoveTrail: () => void
}) {
  const c = useTheme()
  const sportSheet = useSportChangeSheet(sport)
  const title = recordingTitle(sport, trail?.name ?? null)
  return (
    <>
      <View style={styles.heading}>
        <View style={styles.titleRow}>
          <CardTitleText word={{ field: sportField, value: sport, text: title.word }} rest={title.rest} />
          <View style={styles.actions}>
            <IconButton
              compact
              icon="pencil-outline"
              size={PENCIL_SIZE}
              color={c.onSurfaceVariant}
              accessibilityLabel="Change sport"
              onPress={sportSheet.onOpen}
            />
            {trail && (
              <IconButton
                compact
                icon="close"
                color={c.onSurfaceVariant}
                accessibilityLabel="Stop recording along this trail"
                onPress={() => {
                  onRemoveTrail()
                  showToast('Recording without a trail')
                }}
              />
            )}
          </View>
        </View>
        {trail && <TrailSummaryRow trail={trail} />}
      </View>

      {trail && display && <AheadLines sport={sport} display={display} puck={puck} />}

      {trail && <TrailDescription trail={trail} setApart />}

      <SportSheet {...sportSheet.sheet} />
    </>
  )
}

// Laid out while the card is collapsed too, on the curve and the Form then held: the curve is asked for
// and the Form measured only while the lines are shown.
function AheadLines({ sport, display, puck }: { sport: Sport; display: RouteDisplay; puck: number | null }) {
  const c = useTheme()
  const { curve, form } = useCurveAndForm(sport, display.profile, useDetailsShown())
  const times = movingTimes(curve, form)
  return (
    <View style={styles.ahead}>
      {formatTrailAhead(puck === null ? null : trailAhead(display, puck, times)).map((line) => (
        <View key={line.kind} style={styles.aheadLine}>
          <MaterialCommunityIcons
            name={AHEAD_ICONS[line.kind]}
            size={18}
            color={c.onSurface}
            importantForAccessibility="no-hide-descendants"
          />
          <Text style={[styles.aheadText, { color: c.onSurface }]}>{line.text}</Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  heading: { gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actions: { flexDirection: 'row', alignItems: 'center' },
  ahead: { gap: 4 },
  aheadLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  aheadText: { fontSize: 15, flexShrink: 1 },
})
