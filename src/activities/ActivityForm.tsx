import { useCallback, useState } from 'react'
import { Alert, Pressable, StyleSheet, Text } from 'react-native'
import { ActivityMetrics, Effort } from '../data/activities/types'
import { EnumSelector } from '../components/EnumSelector'
import { MetricsGrid } from '../components/MetricsGrid'
import { FormField, FormScreen, FormTextInput, SubmitButton } from '../components/form'
import { sportField, type Sport } from '../sport/sport'
import { saveFormName } from './defaultName'
import { effortField } from './effort'
import { activityMetricTiles } from './format'
import { useTheme } from '../theme/useTheme'
import { errorClass, logEvent } from '../log'

export interface ActivityFormValues {
  name: string
  effort: Effort
  sport: Sport
  comments: string | null
}

export function ActivityForm({
  metrics,
  initialSport,
  linkedTrailName,
  startedAt,
  initialEffort,
  initialComments,
  onSave,
  onDiscard,
}: {
  metrics: ActivityMetrics
  initialSport: Sport
  linkedTrailName: string | null
  startedAt: number
  initialEffort: Effort | null
  initialComments: string
  onSave: (values: ActivityFormValues) => Promise<void>
  onDiscard: () => Promise<void>
}) {
  const c = useTheme()
  // The sport offered until the user chooses one.
  const [chosenSport, setSport] = useState<Sport | null>(null)
  const sport = chosenSport ?? initialSport
  const [typedName, setTypedName] = useState<string | null>(null)
  const [effort, setEffort] = useState<Effort | null>(initialEffort)
  const [comments, setComments] = useState(initialComments)
  const [busy, setBusy] = useState(false)
  const name = saveFormName(typedName, sport, linkedTrailName, startedAt)

  const canSave = name.trim().length > 0 && effort !== null && !busy

  const handleSave = useCallback(async () => {
    if (effort === null) return
    setBusy(true)
    try {
      await onSave({
        name: name.trim(),
        effort,
        sport,
        comments: comments.trim().length > 0 ? comments.trim() : null,
      })
    } catch (error) {
      logEvent('error', 'error', 'saving the activity failed', { errorClass: errorClass(error) })
      Alert.alert('Could not save activity', 'Something went wrong while saving. Please try again.')
      setBusy(false)
    }
  }, [comments, effort, name, onSave, sport])

  const handleDiscard = useCallback(() => {
    Alert.alert('Discard activity?', 'This recording will be permanently deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setBusy(true)
          onDiscard().catch((error) => {
            logEvent('error', 'error', 'discarding the activity failed', { errorClass: errorClass(error) })
            Alert.alert('Could not discard', 'Something went wrong. Please try again.')
            setBusy(false)
          })
        },
      },
    ])
  }, [onDiscard])

  return (
    <FormScreen>
      <MetricsGrid items={activityMetricTiles(metrics, 'form')} />

      <FormField label="Sport *">
        <EnumSelector field={sportField} value={sport} onChange={setSport} />
      </FormField>

      <FormField label="Name *">
        <FormTextInput value={name} onChangeText={setTypedName} placeholder="Activity name" />
      </FormField>

      <FormField label="Effort *">
        <EnumSelector field={effortField} value={effort} onChange={setEffort} />
      </FormField>

      <FormField label="Comments">
        <FormTextInput value={comments} onChangeText={setComments} placeholder="Optional" multiline />
      </FormField>

      <SubmitButton
        accessibilityLabel="Save activity"
        label="Save activity"
        busy={busy}
        disabled={!canSave}
        onPress={handleSave}
      />
      {!canSave && !busy && (
        <Text style={[styles.hint, { color: c.onSurfaceVariant }]}>Name and effort are needed.</Text>
      )}

      <Pressable accessibilityLabel="Discard activity" disabled={busy} onPress={handleDiscard} style={styles.discard}>
        <Text style={[styles.discardLabel, { color: c.danger }]}>Discard</Text>
      </Pressable>
    </FormScreen>
  )
}

const styles = StyleSheet.create({
  hint: { fontSize: 13, textAlign: 'center' },
  discard: { marginTop: 4, paddingVertical: 12, alignItems: 'center' },
  discardLabel: { fontSize: 15, fontWeight: '600' },
})
