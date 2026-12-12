import { useCallback, useState } from 'react'
import { Alert, Pressable, StyleSheet, Text } from 'react-native'
import type { ActivityFormFields, ActivityMetrics } from '../data/activities/types'
import { EnumSelector } from '../components/EnumSelector'
import { MetricsGrid } from '../components/MetricsGrid'
import { HeaderAction } from '../components/HeaderAction'
import { FormField, FormScreen, FormTextInput, SubmitButton } from '../components/form'
import { sportField, type Sport } from '../sport/sport'
import { readEnumValue } from '../fields/enumValue'
import type { ColumnInput, LinksInput } from '../fields/field'
import { fieldsOn, savedFieldValues, type EnteredValues } from '../fields/fields'
import type { NamedLinksPairCode } from '../fields/storedFields'
import { usePreferencesStore } from '../settings/preferencesStore'
import { saveFormName } from './defaultName'
import { activityMetricTiles } from './format'
import { useTheme } from '../theme/useTheme'
import { errorClass, logEvent } from '../log'
import { NamesInput } from './NamesInput'

export function ActivityForm({
  metrics,
  initialSport,
  linkedTrailName,
  startedAt,
  onSave,
  onDiscard,
}: {
  metrics: ActivityMetrics
  initialSport: Sport
  linkedTrailName: string | null
  startedAt: number
  onSave: (values: ActivityFormFields) => Promise<void>
  onDiscard: () => Promise<void>
}) {
  const c = useTheme()
  // The sport offered until the user chooses one.
  const [chosenSport, setSport] = useState<Sport | null>(null)
  const sport = chosenSport ?? initialSport
  const [typedName, setTypedName] = useState<string | null>(null)
  const [entered, setEntered] = useState<EnteredValues>({})
  const [busy, setBusy] = useState(false)
  const switches = usePreferencesStore((s) => s.featureSwitches)
  const name = saveFormName(typedName, sport, linkedTrailName, startedAt)
  const fieldValues = savedFieldValues(entered, switches)

  const canSave = name.trim().length > 0 && !busy

  const handleSave = useCallback(async () => {
    setBusy(true)
    try {
      await onSave({ name: name.trim(), sport, ...fieldValues })
    } catch (error) {
      logEvent('error', 'error', 'saving the activity failed', { errorClass: errorClass(error) })
      Alert.alert('Could not save activity', 'Something went wrong while saving. Please try again.')
      setBusy(false)
    }
  }, [fieldValues, name, onSave, sport])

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
      <HeaderAction icon="save-outline" accessibilityLabel="Save" disabled={!canSave} onPress={handleSave} />

      <MetricsGrid items={activityMetricTiles(metrics, 'form')} />

      <FormField label="Sport *">
        <EnumSelector field={sportField} value={sport} onChange={setSport} />
      </FormField>

      <FormField label="Name *">
        <FormTextInput value={name} onChangeText={setTypedName} placeholder="Activity name" />
      </FormField>

      {fieldsOn(switches).map((field) => (
        <FormField key={field.code} label={field.label}>
          {field.storage === 'column' ? (
            <FieldControl
              storage="column"
              input={field.input}
              value={entered[field.column] ?? null}
              onChange={(value) => setEntered((prev) => ({ ...prev, [field.column]: value }))}
            />
          ) : (
            <FieldControl
              storage="links"
              input={field.input}
              pair={field.pair}
              label={field.label}
              value={entered[field.code] ?? []}
              onChange={(names) => setEntered((prev) => ({ ...prev, [field.code]: names }))}
            />
          )}
        </FormField>
      ))}

      <SubmitButton
        accessibilityLabel="Save activity"
        label="Save activity"
        busy={busy}
        disabled={!canSave}
        onPress={handleSave}
      />
      {!canSave && !busy && (
        <Text style={[styles.hint, { color: c.onSurfaceVariant }]}>A name is needed.</Text>
      )}

      <Pressable accessibilityLabel="Discard activity" disabled={busy} onPress={handleDiscard} style={styles.discard}>
        <Text style={[styles.discardLabel, { color: c.danger }]}>Discard</Text>
      </Pressable>
    </FormScreen>
  )
}

type FieldControlProps =
  | { storage: 'column'; input: ColumnInput; value: string | null; onChange: (value: string) => void }
  | {
      storage: 'links'
      input: LinksInput
      pair: NamedLinksPairCode
      label: string
      value: readonly string[]
      onChange: (names: readonly string[]) => void
    }

// A field's input: an enum field's chips, through the selector the sport's chips use, a text box, or
// the chips of the names its pair knows.
function FieldControl(props: FieldControlProps) {
  if (props.storage === 'links') {
    switch (props.input.kind) {
      case 'names':
        return <NamesInput pair={props.pair} label={props.label} value={props.value} onChange={props.onChange} />
    }
  }
  const { input, value, onChange } = props
  switch (input.kind) {
    case 'enum':
      return input.field.open((field) => <EnumSelector field={field} value={readEnumValue(field, value)} onChange={onChange} />)
    case 'text':
      return <FormTextInput value={value ?? ''} onChangeText={onChange} placeholder="Optional" multiline={input.multiline} />
  }
}

const styles = StyleSheet.create({
  hint: { fontSize: 13, textAlign: 'center' },
  discard: { marginTop: 4, paddingVertical: 12, alignItems: 'center' },
  discardLabel: { fontSize: 15, fontWeight: '600' },
})
