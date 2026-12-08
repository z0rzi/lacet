import { useCallback, useState } from 'react'
import { Alert } from 'react-native'
import { Difficulty, TrailMetrics } from '../data/trails/types'
import { EnumSelector } from '../components/EnumSelector'
import { MetricsGrid } from '../components/MetricsGrid'
import { FormField, FormScreen, FormTextInput, SubmitButton } from '../components/form'
import { sportField, type Sport } from '../sport/sport'
import { difficultyField } from './difficulty'
import { trailMetricTiles } from './format'
import { errorClass, logEvent } from '../log'

export interface TrailFormValues {
  name: string
  difficulty: Difficulty
  sport: Sport
  description: string | null
}

export function TrailForm({
  metrics,
  initialName,
  initialDifficulty,
  initialSport,
  initialDescription,
  submitLabel,
  onSubmit,
}: {
  metrics: TrailMetrics
  initialName: string
  initialDifficulty: Difficulty | null
  initialSport: Sport
  initialDescription: string
  submitLabel: string
  onSubmit: (values: TrailFormValues) => Promise<void>
}) {
  const [name, setName] = useState(initialName)
  const [difficulty, setDifficulty] = useState<Difficulty | null>(initialDifficulty)
  // The sport offered until the user chooses one, so it follows a last sport used read after mount.
  const [chosenSport, setSport] = useState<Sport | null>(null)
  const sport = chosenSport ?? initialSport
  const [description, setDescription] = useState(initialDescription)
  const [saving, setSaving] = useState(false)

  const canSave = name.trim().length > 0 && difficulty !== null && !saving

  const onSave = useCallback(async () => {
    if (difficulty === null) return
    setSaving(true)
    try {
      await onSubmit({
        name: name.trim(),
        difficulty,
        sport,
        description: description.trim().length > 0 ? description.trim() : null,
      })
    } catch (error) {
      logEvent('error', 'error', 'saving the trail failed', { errorClass: errorClass(error) })
      Alert.alert('Could not save trail', 'Something went wrong while saving. Please try again.')
      setSaving(false)
    }
  }, [description, difficulty, name, onSubmit, sport])

  return (
    <FormScreen>
      <MetricsGrid items={trailMetricTiles(metrics)} />

      <FormField label="Sport *">
        <EnumSelector field={sportField} value={sport} onChange={setSport} />
      </FormField>

      <FormField label="Name *">
        <FormTextInput value={name} onChangeText={setName} placeholder="Trail name" />
      </FormField>

      <FormField label="Difficulty *">
        <EnumSelector field={difficultyField} value={difficulty} onChange={setDifficulty} />
      </FormField>

      <FormField label="Description">
        <FormTextInput value={description} onChangeText={setDescription} placeholder="Optional" multiline />
      </FormField>

      <SubmitButton
        accessibilityLabel="Save trail"
        label={submitLabel}
        busy={saving}
        disabled={!canSave}
        onPress={onSave}
      />
    </FormScreen>
  )
}
