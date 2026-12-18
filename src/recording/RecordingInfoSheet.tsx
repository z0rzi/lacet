import { StyleSheet, View } from 'react-native'
import { Trail } from '../data/trails/types'
import type { RouteDisplay } from '../elevation'
import { useTheme } from '../theme/useTheme'
import { IconButton } from '../components/IconButton'
import { showToast } from '../components/toast'
import { CardSections } from '../card/CardSections'
import { TrailSummaryRow } from '../trails/TrailSummaryRow'
import { CardTitleText } from '../components/CardRows'
import { sportField, type Sport } from '../sport/sport'
import { recordingTitle } from './recordingTitle'
import { SportSheet } from './SportSheet'
import { useSportChangeSheet } from './useSportChangeSheet'

// The pencil's glyph fills more of its box than the cross's: drawn smaller, the two read as one size.
const PENCIL_SIZE = 16

// The open sheet's details while recording or paused. They open on the title line: the sport and the
// trail followed, a pencil that changes the sport, and a way to end the trail. Along a trail, its
// summary as the Trails list shows it. Then the card's sections. The figures and the location state
// are the top pill's.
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
  puck: number | null | undefined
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

      <CardSections card="recording" sport={sport} trail={trail} display={display} puck={puck} />

      <SportSheet {...sportSheet.sheet} />
    </>
  )
}

const styles = StyleSheet.create({
  heading: { gap: 2 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actions: { flexDirection: 'row', alignItems: 'center' },
})
